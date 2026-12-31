import type { ImportReport } from '../contract';
import type { operations, paths } from './schema';

type FoundFiles = operations['reportFoundFiles']['requestBody']['content']['application/json'];
type SentFile = operations['importFile']['parameters']['query'];

const IMPORTS_PATH = '/api/imports' satisfies keyof paths;

/** Sends one request about an import. Fails when Velora does not answer with the import. */
async function post(path: string, contentType: string, body: BodyInit): Promise<ImportReport> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  });
  if (!response.ok) throw new Error(`${path} answered ${String(response.status)}`);
  const answer = (await response.json()) as { import: ImportReport };
  return answer.import;
}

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
