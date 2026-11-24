import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppDatabase } from '../shared/types';
import { createSeedDatabase } from '../shared/seedData';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

/**
 * Простая и прозрачная JSON-БД в файле data/db.json.
 * На хакатоне структуру можно открыть в любом редакторе и показать жюри.
 */
export function loadDb(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    saveDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as AppDatabase;
  } catch {
    const seed = createSeedDatabase();
    saveDb(seed);
    return seed;
  }
}

export function saveDb(db: AppDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  // Ограничиваем лог вызовов инструментов 60 последними записями, чтобы файл оставался быстрым
  if (db.traces.length > 60) {
    db.traces = db.traces.slice(-60);
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export function resetDb(): AppDatabase {
  const seed = createSeedDatabase();
  saveDb(seed);
  return seed;
}
