import type { SQLiteDatabase } from 'expo-sqlite';

// Eşitlemeye hazırlık: metin kimlik, updated_at ve yumuşak silme (deleted_at).
// Para tutarları kuruş cinsinden tam sayı olarak saklanır.
const ortak = `
  id TEXT PRIMARY KEY NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT`;

const tablolar: Record<string, string> = {
  seasons: `year INTEGER NOT NULL, start_date TEXT, end_date TEXT`,
  orchards: `name TEXT NOT NULL, donum REAL, location TEXT`,
  workers: `name TEXT NOT NULL, phone TEXT, daily_wage INTEGER NOT NULL`,
  work_days: `worker_id TEXT NOT NULL REFERENCES workers(id),
    orchard_id TEXT REFERENCES orchards(id),
    season_id TEXT NOT NULL REFERENCES seasons(id),
    date TEXT NOT NULL, wage INTEGER NOT NULL`,
  payments: `worker_id TEXT NOT NULL REFERENCES workers(id),
    season_id TEXT NOT NULL REFERENCES seasons(id),
    amount INTEGER NOT NULL, date TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('avans','odeme'))`,
  harvests: `orchard_id TEXT NOT NULL REFERENCES orchards(id),
    season_id TEXT NOT NULL REFERENCES seasons(id),
    date TEXT NOT NULL, sacks REAL, kg REAL`,
  expenses: `season_id TEXT NOT NULL REFERENCES seasons(id),
    category TEXT NOT NULL, amount INTEGER NOT NULL, date TEXT NOT NULL`,
  sales: `season_id TEXT NOT NULL REFERENCES seasons(id),
    kg REAL NOT NULL, unit_price INTEGER NOT NULL, date TEXT NOT NULL`,
  dryings: `orchard_id TEXT NOT NULL REFERENCES orchards(id),
    date TEXT NOT NULL, wet_kg REAL, dry_kg REAL, sample_g REAL, kernel_g REAL`,
  ripeness_photos: `orchard_id TEXT NOT NULL REFERENCES orchards(id),
    date TEXT NOT NULL, photo_uri TEXT NOT NULL,
    label TEXT CHECK (label IN ('erken','yaklasiyor','uygun')),
    prediction TEXT CHECK (prediction IN ('erken','yaklasiyor','uygun')),
    confidence REAL`,
};

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  for (const [ad, alanlar] of Object.entries(tablolar)) {
    await db.execAsync(`CREATE TABLE IF NOT EXISTS ${ad} (${ortak}, ${alanlar});`);
  }
}
