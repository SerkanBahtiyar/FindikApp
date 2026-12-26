import type { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';

// Sıra önemli: bağlı olunan tablolar önce yüklenir.
const tablolar = ['seasons', 'orchards', 'workers', 'work_days', 'payments',
  'harvests', 'expenses', 'sales', 'dryings', 'ripeness_photos'];

export async function exportData(db: SQLiteDatabase) {
  const veri: Record<string, unknown[]> = {};
  for (const t of tablolar) veri[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
  return JSON.stringify({ app: 'findik-defteri', version: 1, veri });
}

// Aynı kimlikli kayıtlar yedekteki haliyle güncellenir, yedekte olmayanlar silinmez.
export async function importData(db: SQLiteDatabase, metin: string) {
  const yedek = JSON.parse(metin);
  if (yedek?.app !== 'findik-defteri' || yedek.version !== 1) throw new Error('Geçersiz yedek');
  await db.withTransactionAsync(async () => {
    for (const t of tablolar) {
      const sutunlar = (await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name);
      const guncelle = sutunlar.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ');
      const sql = `INSERT INTO ${t} (${sutunlar.join(', ')}) VALUES (${sutunlar.map(() => '?').join(', ')})
        ON CONFLICT(id) DO UPDATE SET ${guncelle}`;
      for (const satir of (yedek.veri[t] ?? []) as Record<string, SQLiteBindValue>[]) {
        await db.runAsync(sql, sutunlar.map((c) => satir[c] ?? null));
      }
    }
  });
}
