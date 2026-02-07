import fs from 'fs';
import path from 'path';
import { lofiQueue } from './queue.service';

const TEMP_DIR = path.join(__dirname, '../../temp');
const MAX_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours

export const cleanupTempFiles = () => {
  console.log('[CLEANUP] Starting temporary file cleanup...');
  
  if (!fs.existsSync(TEMP_DIR)) {
    console.log('[CLEANUP] Temp directory does not exist.');
    return;
  }

  const folders = fs.readdirSync(TEMP_DIR);
  const now = Date.now();

  let count = 0;
  folders.forEach((folder) => {
    const folderPath = path.join(TEMP_DIR, folder);
    const stats = fs.statSync(folderPath);

    if (now - stats.mtime.getTime() > MAX_AGE_MS) {
      try {
        fs.rmSync(folderPath, { recursive: true, force: true });
        console.log(`[CLEANUP] Deleted: ${folder}`);
        count++;
      } catch (err) {
        console.error(`[CLEANUP] Failed to delete ${folder}:`, err);
      }
    }
  });

  console.log(`[CLEANUP] Finished. Removed ${count} folders.`);
};

// We can schedule this using BullMQ repeatable job or just a simple setInterval if the server stays up
export const startCleanupScheduler = () => {
  // Run every 6 hours
  setInterval(cleanupTempFiles, 6 * 60 * 60 * 1000);
  // Also run immediately on start
  cleanupTempFiles();
};
