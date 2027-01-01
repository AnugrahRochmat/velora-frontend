/** Types of the backend's contract that more than one layer needs. */
import type { components } from './api/schema';

/** An import as Velora reports it. */
export type ImportReport = components['schemas']['Import'];
/** Why a file was not imported. */
export type FailureReason = ImportReport['failed'][number]['reason'];
