import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { s } from './styles';

type Satir = { id: string; name: string; donum: number | null; year: number; sacks: number; kg: number; eksik: number };

const yuvarla = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

export default function Report({ onBack }: { onBack: () => void }) {
  const db = useSQLiteContext();
  const [satirlar, setSatirlar] = useState<Satir[]>([]);

  useEffect(() => {
    db.getAllAsync<Satir>(`
      SELECT o.id, o.name, o.donum, z.year,
        SUM(h.sacks) AS sacks, COALESCE(SUM(h.kg), 0) AS kg, SUM(h.kg IS NULL) AS eksik
      FROM harvests h
      JOIN orchards o ON o.id = h.orchard_id
      JOIN seasons z ON z.id = h.season_id
      WHERE h.deleted_at IS NULL AND o.deleted_at IS NULL
      GROUP BY o.id, z.year
      ORDER BY z.year DESC, SUM(h.sacks) / o.donum DESC`).then(setSatirlar);
  }, [db]);
  useEffect(() => {
    const geri = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true; });
    return () => geri.remove();
  }, [onBack]);

  const yillar = [...new Set(satirlar.map((r) => r.year))];

  return (
    <SafeAreaView style={s.ekran}>
      <Pressable onPress={onBack}><Text style={s.ad}>‹ Bahçeler</Text></Pressable>
      <Text style={s.baslik}>Verim raporu</Text>
      <ScrollView>
        {!yillar.length && <Text style={s.alt}>Rapor için önce hasat kaydı ekleyin.</Text>}
        {yillar.map((yil) => {
          const liste = satirlar.filter((r) => r.year === yil);
          // Çubuk uzunluğu dönüm başına çuvalı gösterir.
          const enYuksek = Math.max(...liste.map((r) => (r.donum ? r.sacks / r.donum : 0)));
          return (
            <View key={yil} style={{ marginBottom: 20 }}>
              <Text style={s.ad}>{yil}, toplam {yuvarla(liste.reduce((t, r) => t + r.sacks, 0))} çuval</Text>
              {liste.map((r) => {
                const oran = r.donum ? r.sacks / r.donum : 0;
                return (
                  <View key={r.id} style={{ paddingVertical: 10, gap: 4 }}>
                    <Text style={s.ad}>{r.name}: {yuvarla(r.sacks)} çuval</Text>
                    {r.donum ? (
                      <>
                        <View style={{ height: 10, borderRadius: 5, backgroundColor: '#7a4a21', width: `${(oran / enYuksek) * 100}%` }} />
                        <Text style={s.alt}>
                          Dönüm başına {yuvarla(oran)} çuval
                          {r.kg > 0 && !r.eksik ? `, ${yuvarla(r.kg / r.donum)} kg` : ''}
                        </Text>
                      </>
                    ) : (
                      <Text style={s.alt}>Dönüm girilmediği için oran hesaplanamadı.</Text>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
