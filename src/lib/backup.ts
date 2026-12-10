/**
 * Saving and restoring progress.
 *
 * Velyn keeps everything on the phone, so a backup file is how progress survives a new phone or a
 * reinstall. The file is plain JSON: streak, XP, units, flashcards and settings. Voice recordings
 * are not included — they are audio files and would make the backup large.
 */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dayKey } from './dates';
import { getState, replaceState, type AppState } from './store';

const FORMAT = 'velyn-backup';
const VERSION = 1;

type Backup = { format: string; version: number; savedOn: string; state: AppState };

/** Writes the backup and opens the phone's share sheet so it can be kept in Drive, email or Files. */
export async function saveBackup(): Promise<{ shared: boolean; name: string }> {
  const body: Backup = { format: FORMAT, version: VERSION, savedOn: dayKey(), state: getState() };
  const name = `velyn-backup-${dayKey()}.json`;
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(JSON.stringify(body));

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your Velyn backup' });
    return { shared: true, name };
  }
  return { shared: false, name };
}

/** Checks that a picked file really is a Velyn backup before anything is replaced. */
function parse(text: string): Backup {
  let data: Partial<Backup>;
  try {
    data = JSON.parse(text) as Partial<Backup>;
  } catch {
    throw new Error("That file isn't a Velyn backup.");
  }
  if (data.format !== FORMAT || !data.state || typeof data.state !== 'object') {
    throw new Error("That file isn't a Velyn backup.");
  }
  if ((data.version ?? 0) > VERSION) {
    throw new Error('That backup was made by a newer version of Velyn. Update the app first.');
  }
  return { format: FORMAT, version: data.version ?? VERSION, savedOn: data.savedOn ?? '', state: data.state };
}

/**
 * Asks for a backup file and puts its progress back.
 * Returns null if the picker was closed without choosing a file.
 */
export async function restoreBackup(): Promise<{ savedOn: string; languages: number } | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain'] });
  if (picked.canceled || !picked.result) return null;

  const backup = parse(picked.result.textSync());
  replaceState(backup.state);
  return { savedOn: backup.savedOn, languages: backup.state.languages.length };
}
