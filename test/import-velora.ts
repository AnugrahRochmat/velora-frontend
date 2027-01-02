import { vi } from 'vitest';
import type { FailureReason, ImportReport } from '../src/logic/import-result';
import { anImport } from './an-import';
import { fakeVelora } from './velora';

export interface SentFile {
  name: string;
  nextName: string | null;
  size: number;
}

const answer = (status: number, body: unknown) => ({
  ok: status < 300,
  status,
  json: () => Promise.resolve(body),
});

/** Stands in for the browser's `EventSource`, which the test tool does not have. */
function fakeConnections() {
  const connections: { url: string; isOpen: boolean }[] = [];
  vi.stubGlobal(
    'EventSource',
    class {
      private readonly connection;

      constructor(url: string) {
        this.connection = { url, isOpen: true };
        connections.push(this.connection);
      }

      close() {
        this.connection.isOpen = false;
      }
    },
  );
  return connections;
}

/** What Velora holds: the latest import, and whether its result was seen. */
function fakeImports() {
  const latest: { report?: ImportReport; isSeen: boolean } = { isSeen: false };

  function keep(report: ImportReport) {
    latest.report = report;
    return answer(200, { import: report });
  }

  function current() {
    const { report, isSeen } = latest;
    const isEnded = report?.status === 'finished' || report?.status === 'stopped';
    return answer(200, { import: isEnded && isSeen ? null : (report ?? null) });
  }

  return {
    latest,
    keep,
    /** Another tab, or an earlier one, has this import. */
    holds(report: ImportReport | undefined) {
      latest.report = report;
      latest.isSeen = false;
    },
    read(path: string) {
      const [, id, action] = /^\/api\/imports\/([^/]+)\/?(seen)?$/.exec(path) ?? [];
      if (id === 'current') return current();
      if (!latest.report || latest.report.id !== id) return answer(404, { message: 'unknown' });
      if (action) latest.isSeen = true;
      return answer(200, { import: latest.report });
    },
  };
}

/**
 * A Velora that imports: it adds every file that is sent. A test can hold back the answer to
 * each file, or make a request fail.
 */
export function fakeImportVelora() {
  const velora = fakeVelora();
  const imports = fakeImports();
  const connections = fakeConnections();
  const sent: SentFile[] = [];
  const found: unknown[] = [];
  const settings = {
    startStatus: 201,
    failFilesFrom: Number.POSITIVE_INFINITY,
    currentStatus: 200,
    holdFiles: false,
    holdStart: false,
    /** The distance of each ride an import reports as added. */
    addedDistanceKm: 20,
    /** Answers every upload with "too large". */
    refuseUploads: false,
    holdFound: false,
    holdStop: false,
    stopStatus: 200,
  };
  const heldStops: (() => void)[] = [];
  const hasEnded = () => ['finished', 'stopped'].includes(report().status);
  const notSent: unknown[] = [];
  const held: (() => void)[] = [];
  /** The fake that knows whether Velora runs, and holds the rides. */
  const plain = velora.fetch.getMockImplementation();
  const report = () => imports.latest.report ?? anImport();

  function takeFile(address: URL, body: ArrayBuffer) {
    const name = address.searchParams.get('name') ?? '';
    const nextName = address.searchParams.get('nextName');
    sent.push({ name, nextName, size: body.byteLength });
    if (settings.refuseUploads) return answer(413, { message: 'too large' });
    if (sent.length >= settings.failFilesFrom) return answer(500, { message: 'broken' });
    const addedCount = report().addedCount + 1;
    return imports.keep({
      ...report(),
      status: nextName === null ? 'finished' : 'running',
      filesRead: report().filesRead + 1,
      currentFileName: nextName,
      addedCount,
      newestAdded: Array.from({ length: Math.min(addedCount, 5) }, () => ({
        startedAt: '2020-01-01T06:00:00Z',
        distanceKm: settings.addedDistanceKm,
      })),
      ridesInVelora: 38 + addedCount,
    });
  }

  function takeNotSent(body: { name: string; reason: FailureReason; nextName?: string }) {
    notSent.push(body);
    const { name, reason, nextName } = body;
    return imports.keep({
      ...report(),
      status: nextName === undefined ? 'finished' : 'running',
      filesRead: report().filesRead + 1,
      currentFileName: nextName ?? null,
      failed: [...report().failed, { name, reason }],
    });
  }

  function start() {
    if (settings.startStatus !== 201) return answer(settings.startStatus, { message: 'no' });
    imports.holds(anImport({ status: 'looking', totalFiles: null, ridesInVelora: 38 }));
    return answer(201, { import: imports.latest.report });
  }

  function list(body: { totalFiles: number; folderCount: number; firstName?: string }) {
    found.push(body);
    return imports.keep({
      ...report(),
      status: body.totalFiles === 0 ? 'finished' : 'running',
      totalFiles: body.totalFiles,
      folderCount: body.folderCount,
      currentFileName: body.firstName ?? null,
    });
  }

  const json = (init?: RequestInit): unknown => JSON.parse(init?.body as string);

  function read(path: string) {
    if (settings.currentStatus !== 200) return answer(settings.currentStatus, {});
    return imports.read(path);
  }

  /** Like Velora, an import that has ended is left as it is. */
  async function stop(id: string) {
    if (settings.holdStop) await new Promise<void>((resolve) => heldStops.push(resolve));
    if (settings.stopStatus !== 200) return answer(settings.stopStatus, { message: 'broken' });
    if (imports.latest.report?.id !== id) return answer(404, { message: 'unknown' });
    if (hasEnded()) return answer(200, { import: report() });
    return imports.keep({ ...report(), status: 'stopped', currentFileName: null });
  }

  const isHeld = (isList: boolean, isFile: boolean) =>
    (isList && settings.holdFound) || (isFile && settings.holdFiles);

  /** What the tab sends of a started import: its list, a file, or why not a file. */
  async function take(address: URL, init?: RequestInit) {
    const isList = address.pathname.endsWith('/found');
    const isFile = address.pathname.endsWith('/files');
    if (isHeld(isList, isFile)) await new Promise<void>((resolve) => held.push(resolve));
    if (hasEnded()) return answer(409, { message: 'This import has ended.' });
    if (isList) return list(json(init) as Parameters<typeof list>[0]);
    if (isFile) return takeFile(address, init?.body as ArrayBuffer);
    return takeNotSent(json(init) as Parameters<typeof takeNotSent>[0]);
  }

  const importing = async (path: string, init?: RequestInit) => {
    const address = new URL(path, 'http://velora.test');
    if (address.pathname === '/api/imports') {
      if (settings.holdStart) await new Promise<void>((resolve) => held.push(resolve));
      return start();
    }
    const [, stopped] = /^\/api\/imports\/([^/]+)\/stop$/.exec(address.pathname) ?? [];
    if (stopped) return stop(stopped);
    const isSent = /\/(found|files|not-sent)$/.test(address.pathname);
    return isSent ? take(address, init) : read(address.pathname);
  };
  // `stop` of the plain fake replaces its behaviour, not this implementation.
  let isStopped = false;
  velora.fetch.mockImplementation((path, init) => {
    if (isStopped) return Promise.reject(new TypeError('Failed to fetch'));
    const isPlain = path === '/api/health' || path === '/api/rides';
    return isPlain && plain ? plain(path, init) : importing(path, init);
  });

  return {
    ...velora,
    settings,
    sent,
    notSent,
    found,
    connections,
    holds: (held: ImportReport | undefined) => {
      imports.holds(held);
    },
    stop: () => (isStopped = true),
    /** Answers the Stop import that is waiting. */
    answerStop: () => heldStops.shift()?.(),
    stopRequests: () => velora.fetch.mock.calls.filter(([path]) => path.endsWith('/stop')),
    /** Answers the start, the list or the file that is waiting. */
    answerFile: () => held.shift()?.(),
    /** The requests about imports. */
    requests: () =>
      velora.fetch.mock.calls.filter(([path]) => path !== '/api/health' && path !== '/api/rides'),
    seenRequests: () => velora.fetch.mock.calls.filter(([path]) => path.endsWith('/seen')),
  };
}
