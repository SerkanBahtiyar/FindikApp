import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

export type Worker = { id: string; name: string; daily_wage: number; balance: number };

export function listWorkers(db: SQLiteDatabase) {
  return db.getAllAsync<Worker>(`
    SELECT w.id, w.name, w.daily_wage,
      COALESCE((SELECT SUM(wage) FROM work_days d
                WHERE d.worker_id = w.id AND d.deleted_at IS NULL), 0)
    - COALESCE((SELECT SUM(amount) FROM payments p
                WHERE p.worker_id = w.id AND p.deleted_at IS NULL), 0) AS balance
    FROM workers w
    WHERE w.deleted_at IS NULL
    ORDER BY w.name`);
}

export function addWorker(db: SQLiteDatabase, name: string, dailyWage: number) {
  return db.runAsync(
    'INSERT INTO workers (id, name, daily_wage) VALUES (?, ?, ?)',
    randomUUID(), name, dailyWage,
  );
}
