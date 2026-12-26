import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { bugun } from './records';

export type Hareket = { id: string; kind: 'masraf' | 'satis'; title: string; date: string; amount: number };

const sezon = () => `season-${new Date().getFullYear()}`;

async function sezonuHazirla(db: SQLiteDatabase) {
  await db.runAsync('INSERT OR IGNORE INTO seasons (id, year) VALUES (?, ?)', sezon(), new Date().getFullYear());
}

export function listMoves(db: SQLiteDatabase) {
  return db.getAllAsync<Hareket>(`
    SELECT id, 'masraf' AS kind, category AS title, date, amount FROM expenses
      WHERE season_id = ? AND deleted_at IS NULL
    UNION ALL
    SELECT id, 'satis' AS kind, kg || ' kg satış' AS title, date,
      CAST(ROUND(kg * unit_price) AS INTEGER) AS amount FROM sales
      WHERE season_id = ? AND deleted_at IS NULL
    ORDER BY date DESC`, sezon(), sezon());
}

// İşçilik gideri çalışılan günlerden gelir; avans ve ödemeler ayrıca sayılmaz.
export async function laborTotal(db: SQLiteDatabase) {
  const r = await db.getFirstAsync<{ t: number }>(
    'SELECT COALESCE(SUM(wage), 0) AS t FROM work_days WHERE season_id = ? AND deleted_at IS NULL', sezon());
  return r?.t ?? 0;
}

export async function addExpense(db: SQLiteDatabase, category: string, amount: number) {
  await sezonuHazirla(db);
  await db.runAsync('INSERT INTO expenses (id, season_id, category, amount, date) VALUES (?, ?, ?, ?, ?)',
    randomUUID(), sezon(), category, amount, bugun());
}

export async function addSale(db: SQLiteDatabase, kg: number, unitPrice: number) {
  await sezonuHazirla(db);
  await db.runAsync('INSERT INTO sales (id, season_id, kg, unit_price, date) VALUES (?, ?, ?, ?, ?)',
    randomUUID(), sezon(), kg, unitPrice, bugun());
}

export function deleteMove(db: SQLiteDatabase, h: Hareket) {
  const tablo = h.kind === 'masraf' ? 'expenses' : 'sales';
  return db.runAsync(
    `UPDATE ${tablo} SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`, h.id);
}
