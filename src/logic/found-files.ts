/** Which of the picked files count, what they are called and in which order they are sent. */

/** `.FIT` in capitals counts as `.fit` (AC-2). */
export const isFitName = (name: string) => /\.fit$/i.test(name);

/** The name of a file in a dropped folder, with its subfolders but without the folder itself. */
export const nameInFolder = (fullPath: string) => fullPath.split('/').slice(2).join('/');

export const inPathOrder = <T extends { name: string }>(files: readonly T[]): T[] =>
  [...files].sort((first, second) => first.name.localeCompare(second.name));
