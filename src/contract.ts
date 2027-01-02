/** Types of the backend's contract that more than one layer needs. */
import type { components } from './api/schema';

/** A ride as Velora lists it: numbers as shown, `null` for what was not recorded. */
export type Ride = components['schemas']['Ride'];
/** A ride's elevation along its distance. */
export type RideShape = NonNullable<Ride['shape']>;
/** An import as Velora reports it. */
export type ImportReport = components['schemas']['Import'];
/** Why a file was not imported. */
export type FailureReason = ImportReport['failed'][number]['reason'];
