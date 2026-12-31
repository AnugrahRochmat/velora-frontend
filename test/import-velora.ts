import type { ImportReport } from '../src/logic/import-result';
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

/**
 * A Velora that imports: it adds every file that has bytes. A test can hold back the answer to
 * each file, or make a request fail.
 */
export function fakeImportVelora() {
  const velora = fakeVelora();
  const sent: SentFile[] = [];
  const found: unknown[] = [];
  const settings = {
    startStatus: 201,
    failFilesFrom: Number.POSITIVE_INFINITY,
    holdFiles: false,
  };
  const held: (() => void)[] = [];
  let report: ImportReport = anImport();
  const health = velora.fetch.getMockImplementation();

  function takeFile(address: URL, body: ArrayBuffer) {
    const name = address.searchParams.get('name') ?? '';
    const nextName = address.searchParams.get('nextName');
    sent.push({ name, nextName, size: body.byteLength });
    const addedCount = report.addedCount + (body.byteLength > 0 ? 1 : 0);
    report = {
      ...report,
      status: nextName === null ? 'finished' : 'running',
      filesRead: report.filesRead + 1,
      currentFileName: nextName,
      addedCount,
      newestAdded: Array.from({ length: Math.min(addedCount, 5) }, () => ({
        startedAt: '2020-01-01T06:00:00Z',
        distanceKm: 20,
      })),
      ridesInVelora: 38 + addedCount,
    };
    return answer(sent.length >= settings.failFilesFrom ? 500 : 200, { import: report });
  }

  function list(body: { totalFiles: number; folderCount: number; firstName?: string }) {
    found.push(body);
    report = {
      ...report,
      status: body.totalFiles === 0 ? 'finished' : 'running',
      totalFiles: body.totalFiles,
      folderCount: body.folderCount,
      currentFileName: body.firstName ?? null,
    };
    return answer(200, { import: report });
  }

  const importing = async (path: string, init?: RequestInit) => {
    if (path === '/api/health' && health) return health(path, init);
    const address = new URL(path, 'http://velora.test');
    if (address.pathname === '/api/imports') {
      report = anImport({ status: 'looking', totalFiles: null, ridesInVelora: 38 });
      return answer(settings.startStatus, { import: report });
    }
    if (address.pathname.endsWith('/found')) {
      return list(JSON.parse(init?.body as string) as Parameters<typeof list>[0]);
    }
    if (settings.holdFiles) await new Promise<void>((resolve) => held.push(resolve));
    return takeFile(address, init?.body as ArrayBuffer);
  };
  // `stop` of the plain fake replaces its behaviour, not this implementation.
  let isStopped = false;
  velora.fetch.mockImplementation((path, init) =>
    isStopped ? Promise.reject(new TypeError('Failed to fetch')) : importing(path, init),
  );

  return {
    ...velora,
    settings,
    sent,
    found,
    stop: () => (isStopped = true),
    /** Answers the file that is waiting. */
    answerFile: () => held.shift()?.(),
    requests: () => velora.fetch.mock.calls.filter(([path]) => path !== '/api/health'),
  };
}
