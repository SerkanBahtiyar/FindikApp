import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

export type Kayit = { id: string; kind: 'gun' | 'avans' | 'odeme'; date: string; amount: number };

export function bugun() {
  const d = new Date();
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

// İçinde bulunulan yılın sezonu yoksa oluşturur.
async function sezonId(db: SQLiteDatabase, tarih: string) {
  const yil = Number(tarih.slice(0, 4));
  const id = `season-${yil}`;
  await db.runAsync('INSERT OR IGNORE INTO seasons (id, year) VALUES (?, ?)', id, yil);
  return id;
}

export function listRecords(db: SQLiteDatabase, workerId: string) {
  return db.getAllAsync<Kayit>(`
    SELECT id, 'gun' AS kind, date, wage AS amount FROM work_days
      WHERE worker_id = ? AND deleted_at IS NULL
    UNION ALL
    SELECT id, type AS kind, date, amount FROM payments
      WHERE worker_id = ? AND deleted_at IS NULL
    ORDER BY date DESC`, workerId, workerId);
}

// Aynı işçiye aynı gün ikinci kez yazılmaz.
export async function addWorkDay(db: SQLiteDatabase, workerId: string, wage: number, date = bugun()) {
  const var_ = await db.getFirstAsync(
    'SELECT id FROM work_days WHERE worker_id = ? AND date = ? AND deleted_at IS NULL',
    workerId, date);
  if (var_) return false;
  await db.runAsync(
    'INSERT INTO work_days (id, worker_id, season_id, date, wage) VALUES (?, ?, ?, ?, ?)',
    randomUUID(), workerId, await sezonId(db, date), date, wage);
  return true;
}

export async function addPayment(db: SQLiteDatabase, workerId: string, amount: number, type: 'avans' | 'odeme', date = bugun()) {
  await db.runAsync(
    'INSERT INTO payments (id, worker_id, season_id, amount, date, type) VALUES (?, ?, ?, ?, ?, ?)',
    randomUUID(), workerId, await sezonId(db, date), amount, date, type);
}

export function deleteRecord(db: SQLiteDatabase, k: Kayit) {
  const tablo = k.kind === 'gun' ? 'work_days' : 'payments';
  return db.runAsync(
    `UPDATE ${tablo} SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`, k.id);
}
