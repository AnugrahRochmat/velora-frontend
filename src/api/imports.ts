import type { ImportReport } from '../contract';
import type { operations, paths } from './schema';

type FoundFiles = operations['reportFoundFiles']['requestBody']['content']['application/json'];
type SentFile = operations['importFile']['parameters']['query'];
type FileNotSent = operations['reportFileNotSent']['requestBody']['content']['application/json'];

const IMPORTS_PATH = '/api/imports' satisfies keyof paths;
const CURRENT_PATH = '/api/imports/current' satisfies keyof paths;

/** Velora answered, but not with what was asked for. */
export class RefusedRequest extends Error {
  readonly status: number;

  constructor(path: string, status: number) {
    super(`${path} answered ${String(status)}`);
    this.status = status;
  }
}

/** Sends one request about an import. Fails when Velora does not answer with what was asked. */
async function ask<T = ImportReport>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: 'no-store', ...init });
  if (!response.ok) throw new RefusedRequest(path, response.status);
  const answer = (await response.json()) as { import: T };
  return answer.import;
}

const post = (path: string, contentType: string, body: BodyInit) =>
  ask(path, { method: 'POST', headers: { 'Content-Type': contentType }, body });

const postJson = (path: string, body: object) =>
  post(path, 'application/json', JSON.stringify(body));

export function startImport() {
  return postJson(IMPORTS_PATH, {});
}

export function reportFoundFiles(id: string, files: FoundFiles) {
  return postJson(`${IMPORTS_PATH}/${id}/found`, files);
}

export function sendFile(id: string, { name, nextName }: SentFile, bytes: ArrayBuffer) {
  const query = new URLSearchParams(nextName === undefined ? { name } : { name, nextName });
  const path = `${IMPORTS_PATH}/${id}/files?${query.toString()}`;
  return post(path, 'application/octet-stream', bytes);
}

/** A file the browser does not send, and why. */
export function reportFileNotSent(id: string, file: FileNotSent) {
  return postJson(`${IMPORTS_PATH}/${id}/files/not-sent`, file);
}

/** The running import, or an ended one that has not been seen. */
export function getCurrentImport() {
  return ask<ImportReport | null>(CURRENT_PATH);
}

/** Nothing when Velora no longer knows this import. */
export async function getImport(id: string): Promise<ImportReport | null> {
  try {
    return await ask(`${IMPORTS_PATH}/${id}`);
  } catch (error) {
    if (error instanceof RefusedRequest && error.status === 404) return null;
    throw error;
  }
}

// These requests have no body, so they must not name a content type: Velora would refuse them.
const postNothing = (path: string) => ask(path, { method: 'POST' });

export function markImportSeen(id: string) {
  return postNothing(`${IMPORTS_PATH}/${id}/seen`);
}

/** Answers with the ended import, which is "finished" when it ended before it could be stopped. */
export function stopImport(id: string) {
  return postNothing(`${IMPORTS_PATH}/${id}/stop`);
}

/**
 * Tells Velora that this tab is here for as long as the connection is open. Velora sends nothing
 * over it, and the browser reconnects by itself after a break. Returns how to close it.
 */
export function holdConnection(id: string): () => void {
  const connection = new EventSource(`${IMPORTS_PATH}/${id}/connection`);
  return () => {
    connection.close();
  };
}
