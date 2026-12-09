/** The learner's own voice recordings, kept in the app's files as recordings/<language>/<word>.m4a. */
import { Directory, File, Paths } from 'expo-file-system';
import { setRecorded } from './progress';

export function recordingFile(code: string, itemId: string): File {
  return new File(Paths.document, 'recordings', code, `${itemId}.m4a`);
}

/** Moves a finished recording from the recorder's temporary file into place, replacing any older one. */
export async function saveRecording(code: string, itemId: string, tempUri: string) {
  new Directory(Paths.document, 'recordings', code).create({ intermediates: true, idempotent: true });
  const target = recordingFile(code, itemId);
  if (target.exists) target.delete();
  await new File(tempUri).move(target);
  setRecorded(code, itemId, true);
}

export function deleteRecording(code: string, itemId: string) {
  const file = recordingFile(code, itemId);
  if (file.exists) file.delete();
  setRecorded(code, itemId, false);
}
