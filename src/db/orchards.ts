import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { bugun } from './records';

export type Bahce = { id: string; name: string; donum: number | null; sacks: number; kg: number };
export type Hasat = { id: string; date: string; sacks: number; kg: number | null };

// Toplamlar yalnızca içinde bulunulan yılın hasadını sayar.
export function listOrchards(db: SQLiteDatabase) {
  return db.getAllAsync<Bahce>(`
    SELECT o.id, o.name, o.donum,
      COALESCE(SUM(h.sacks), 0) AS sacks, COALESCE(SUM(h.kg), 0) AS kg
    FROM orchards o
    LEFT JOIN harvests h ON h.orchard_id = o.id AND h.deleted_at IS NULL AND h.season_id = ?
    WHERE o.deleted_at IS NULL
    GROUP BY o.id ORDER BY o.name`, `season-${new Date().getFullYear()}`);
}

export function addOrchard(db: SQLiteDatabase, name: string, donum: number | null) {
  return db.runAsync('INSERT INTO orchards (id, name, donum) VALUES (?, ?, ?)', randomUUID(), name, donum);
}

export function listHarvests(db: SQLiteDatabase, orchardId: string) {
  return db.getAllAsync<Hasat>(
    'SELECT id, date, sacks, kg FROM harvests WHERE orchard_id = ? AND season_id = ? AND deleted_at IS NULL ORDER BY date DESC',
    orchardId, `season-${new Date().getFullYear()}`);
}

export async function addHarvest(db: SQLiteDatabase, orchardId: string, sacks: number, kg: number | null, date = bugun()) {
  const yil = Number(date.slice(0, 4));
  await db.runAsync('INSERT OR IGNORE INTO seasons (id, year) VALUES (?, ?)', `season-${yil}`, yil);
  await db.runAsync(
    'INSERT INTO harvests (id, orchard_id, season_id, date, sacks, kg) VALUES (?, ?, ?, ?, ?, ?)',
    randomUUID(), orchardId, `season-${yil}`, date, sacks, kg);
}

export function deleteHarvest(db: SQLiteDatabase, id: string) {
  return db.runAsync(
    "UPDATE harvests SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?", id);
}
