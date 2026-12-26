import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import DateStepper from './DateStepper';
import { bugun } from './db/records';
import { s } from './styles';

type Kayit = { id: string; date: string; wet_kg: number | null; dry_kg: number | null; sample_g: number | null; kernel_g: number | null };

const yuzde = (pay: number, payda: number) => `%${((pay / payda) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;

export default function Drying({ orchardId, onBack }: { orchardId: string; onBack: () => void }) {
  const db = useSQLiteContext();
  const [liste, setListe] = useState<Kayit[]>([]);
  const [tarih, setTarih] = useState(bugun);
  const [alanlar, setAlanlar] = useState(['', '', '', '']);
  const ipuclari = ['Yaş kilo', 'Kuru kabuklu kilo', 'Numune, kabuklu (gram)', 'Numuneden çıkan iç (gram)'];

  const yukle = useCallback(async () => setListe(await db.getAllAsync<Kayit>(
    'SELECT * FROM dryings WHERE orchard_id = ? AND deleted_at IS NULL ORDER BY date DESC', orchardId)), [db, orchardId]);
  useEffect(() => { yukle(); }, [yukle]);
  useEffect(() => {
    const geri = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true; });
    return () => geri.remove();
  }, [onBack]);

  async function kaydet() {
    const [yas, kuru, numune, ic] = alanlar.map((t) => (t.trim() ? Number(t.replace(',', '.')) : null));
    // Her çift ya boş olmalı ya da iki değeri de geçerli olmalı.
    const gecerli = (tum: number | null, parca: number | null) =>
      (tum === null && parca === null) || (tum !== null && parca !== null && parca > 0 && parca <= tum);
    if (!gecerli(yas, kuru) || !gecerli(numune, ic) || (yas === null && numune === null)) {
      Alert.alert('Bilgiyi kontrol edin', 'Kilo veya numune çiftini eksiksiz yazın. İkinci değer ilkinden büyük olamaz.');
      return;
    }
    await db.runAsync(
      'INSERT INTO dryings (id, orchard_id, date, wet_kg, dry_kg, sample_g, kernel_g) VALUES (?, ?, ?, ?, ?, ?, ?)',
      randomUUID(), orchardId, tarih, yas, kuru, numune, ic);
    setAlanlar(['', '', '', '']);
    await yukle();
  }

  function sil(id: string) {
    Alert.alert('Kayıt silinsin mi?', '', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => {
        await db.runAsync("UPDATE dryings SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?", id);
        await yukle();
      } },
    ]);
  }

  const form = (
    <View style={{ gap: 12 }}>
      <Pressable onPress={onBack}><Text style={s.ad}>‹ Bahçe</Text></Pressable>
      <Text style={s.baslik}>Kurutma ve randıman</Text>
      <DateStepper date={tarih} onChange={setTarih} />
      {ipuclari.map((ipucu, i) => (
        <TextInput key={ipucu} style={s.girdi} placeholder={ipucu} placeholderTextColor="#6b6b5f" keyboardType="decimal-pad"
          value={alanlar[i]} onChangeText={(t) => setAlanlar((o) => o.map((v, j) => (j === i ? t : v)))} />
      ))}
      <Pressable style={s.dugme} onPress={kaydet}><Text style={s.dugmeYazi}>Kaydet</Text></Pressable>
    </View>
  );

  return (
    <SafeAreaView style={s.ekran}>
      <FlatList
        data={liste}
        keyExtractor={(k) => k.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={form}
        ListEmptyComponent={<Text style={s.alt}>Henüz kayıt yok.</Text>}
        renderItem={({ item: k }) => (
          <Pressable style={s.satir} onLongPress={() => sil(k.id)}>
            <Text style={s.ad}>{k.date.split('-').reverse().join('.')}</Text>
            <View>
              {k.wet_kg && k.dry_kg ? <Text style={s.alt}>{k.wet_kg} → {k.dry_kg} kg (kalan {yuzde(k.dry_kg, k.wet_kg)})</Text> : null}
              {k.sample_g && k.kernel_g ? <Text style={s.ad}>Randıman {yuzde(k.kernel_g, k.sample_g)}</Text> : null}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
