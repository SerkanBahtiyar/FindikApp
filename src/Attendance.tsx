import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, FlatList, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import DateStepper from './DateStepper';
import { addWorkDay, bugun } from './db/records';
import type { Worker } from './db/workers';
import { s, tl } from './styles';

export default function Attendance({ workers, onBack }: { workers: Worker[]; onBack: () => void }) {
  const db = useSQLiteContext();
  const [kayitli, setKayitli] = useState<string[]>([]);
  const [tarih, setTarih] = useState(bugun);
  const [secilen, setSecilen] = useState<string[]>([]);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  const yukle = useCallback(async () => {
    const r = await db.getAllAsync<{ worker_id: string }>(
      'SELECT worker_id FROM work_days WHERE date = ? AND deleted_at IS NULL', tarih);
    setKayitli(r.map((x) => x.worker_id));
  }, [db, tarih]);
  useEffect(() => { setSecilen([]); yukle(); }, [yukle]);
  useEffect(() => {
    const geri = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true; });
    return () => geri.remove();
  }, [onBack]);

  const bekleyen = workers.filter((w) => !kayitli.includes(w.id));
  const hepsiSecili = bekleyen.length > 0 && secilen.length === bekleyen.length;

  const degistir = (id: string) =>
    setSecilen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  async function kaydet() {
    if (!secilen.length) {
      Alert.alert('Seçim yok', 'Çalışan işçileri işaretleyin.');
      return;
    }
    setKaydediliyor(true);
    for (const w of bekleyen.filter((x) => secilen.includes(x.id))) {
      await addWorkDay(db, w.id, w.daily_wage, tarih);
    }
    onBack();
  }

  return (
    <SafeAreaView style={s.ekran}>
      <Pressable onPress={onBack}><Text style={s.ad}>‹ İşçiler</Text></Pressable>
      <Text style={s.baslik}>Yoklama</Text>
      <DateStepper date={tarih} onChange={setTarih} />
      <Pressable onPress={() => setSecilen(hepsiSecili ? [] : bekleyen.map((w) => w.id))}>
        <Text style={s.ad}>{hepsiSecili ? 'Seçimi kaldır' : 'Tümünü seç'}</Text>
      </Pressable>
      <FlatList
        data={workers}
        keyExtractor={(w) => w.id}
        renderItem={({ item }) => {
          const var_ = kayitli.includes(item.id);
          return (
            <Pressable style={s.satir} disabled={var_} onPress={() => degistir(item.id)}>
              <Text style={s.ad}>{var_ || secilen.includes(item.id) ? '☑' : '☐'}  {item.name}</Text>
              <Text style={s.alt}>{var_ ? 'Kayıtlı' : tl(item.daily_wage)}</Text>
            </Pressable>
          );
        }}
      />
      <Pressable style={s.dugme} disabled={kaydediliyor} onPress={kaydet}>
        <Text style={s.dugmeYazi}>Yoklamayı kaydet ({secilen.length})</Text>
      </Pressable>
    </SafeAreaView>
  );
}
