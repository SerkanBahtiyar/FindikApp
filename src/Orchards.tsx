import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { addHarvest, addOrchard, deleteHarvest, listHarvests, listOrchards, type Bahce, type Hasat } from './db/orchards';
import DateStepper from './DateStepper';
import Drying from './Drying';
import Edit from './Edit';
import Report from './Report';
import { bugun } from './db/records';
import { s } from './styles';

// Boşsa null, geçersizse NaN döner.
const sayi = (t: string) => (t.trim() ? Number(t.replace(',', '.')) : null);

function Detay({ bahce, onBack }: { bahce: Bahce; onBack: () => void }) {
  const db = useSQLiteContext();
  const [hasatlar, setHasatlar] = useState<Hasat[]>([]);
  const [cuval, setCuval] = useState('');
  const [kg, setKg] = useState('');
  const [tarih, setTarih] = useState(bugun);
  const [duzenle, setDuzenle] = useState(false);
  const [kurutma, setKurutma] = useState(false);

  const yukle = useCallback(async () => setHasatlar(await listHarvests(db, bahce.id)), [db, bahce.id]);
  useEffect(() => { yukle(); }, [yukle]);
  useEffect(() => {
    const geri = BackHandler.addEventListener('hardwareBackPress', () => { if (duzenle) setDuzenle(false); else onBack(); return true; });
    return () => geri.remove();
  }, [onBack, duzenle]);

  async function kaydet() {
    const c = sayi(cuval);
    const k = sayi(kg);
    if (c === null || !(c > 0) || (k !== null && !(k > 0))) {
      Alert.alert('Bilgi eksik', 'Çuval sayısını yazın. Kilo isteğe bağlıdır.');
      return;
    }
    await addHarvest(db, bahce.id, c, k, tarih);
    setCuval('');
    setKg('');
    await yukle();
  }

  function sil(h: Hasat) {
    Alert.alert('Kayıt silinsin mi?', `${h.sacks} çuval`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => { await deleteHarvest(db, h.id); await yukle(); } },
    ]);
  }

  if (kurutma) return <Drying orchardId={bahce.id} onBack={() => setKurutma(false)} />;

  if (duzenle) {
    return (
      <Edit table="orchards" id={bahce.id} name={bahce.name} value={bahce.donum ? String(bahce.donum) : ''}
        warning="Bahçe ve hasatları listelerden ve verim raporundan kaldırılır."
        onDone={onBack} onCancel={() => setDuzenle(false)} />
    );
  }

  return (
    <SafeAreaView style={s.ekran}>
      <Pressable onPress={onBack}><Text style={s.ad}>‹ Bahçeler</Text></Pressable>
      <Text style={s.baslik}>{bahce.name}</Text>
      <Pressable onPress={() => setDuzenle(true)}><Text style={s.ad}>Düzenle veya sil</Text></Pressable>
      <Text style={s.ad}>Bu yıl: {hasatlar.reduce((t, h) => t + h.sacks, 0)} çuval</Text>
      <DateStepper date={tarih} onChange={setTarih} />
      <TextInput style={s.girdi} placeholder="Çuval sayısı" placeholderTextColor="#6b6b5f"
        value={cuval} onChangeText={setCuval} keyboardType="decimal-pad" />
      <TextInput style={s.girdi} placeholder="Kilo (isteğe bağlı)" placeholderTextColor="#6b6b5f"
        value={kg} onChangeText={setKg} keyboardType="decimal-pad" />
      <Pressable style={s.dugme} onPress={kaydet}>
        <Text style={s.dugmeYazi}>Hasat ekle</Text>
      </Pressable>
      <Pressable style={s.dugme} onPress={() => setKurutma(true)}>
        <Text style={s.dugmeYazi}>Kurutma ve randıman</Text>
      </Pressable>
      <FlatList
        data={hasatlar}
        keyExtractor={(h) => h.id}
        ListEmptyComponent={<Text style={s.alt}>Bu yıl henüz hasat kaydı yok.</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.satir} onLongPress={() => sil(item)}>
            <Text style={s.ad}>{item.date.split('-').reverse().join('.')}</Text>
            <Text style={s.ad}>{item.sacks} çuval{item.kg ? `, ${item.kg} kg` : ''}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

export default function Orchards() {
  const db = useSQLiteContext();
  const [bahceler, setBahceler] = useState<Bahce[]>([]);
  const [ad, setAd] = useState('');
  const [donum, setDonum] = useState('');
  const [secili, setSecili] = useState<Bahce | null>(null);
  const [rapor, setRapor] = useState(false);

  const yukle = useCallback(async () => setBahceler(await listOrchards(db)), [db]);
  useEffect(() => { yukle(); }, [yukle]);
  const geri = useCallback(() => { setSecili(null); setRapor(false); yukle(); }, [yukle]);

  async function kaydet() {
    const d = sayi(donum);
    if (!ad.trim() || (d !== null && !(d > 0))) {
      Alert.alert('Bilgi eksik', 'Bahçe adını yazın. Dönüm isteğe bağlıdır.');
      return;
    }
    await addOrchard(db, ad.trim(), d);
    setAd('');
    setDonum('');
    await yukle();
  }

  if (rapor) return <Report onBack={geri} />;
  if (secili) return <Detay bahce={secili} onBack={geri} />;

  return (
    <SafeAreaView style={s.ekran}>
      <Text style={s.baslik}>Bahçeler</Text>
      <TextInput style={s.girdi} placeholder="Bahçe adı" placeholderTextColor="#6b6b5f"
        value={ad} onChangeText={setAd} />
      <TextInput style={s.girdi} placeholder="Dönüm (isteğe bağlı)" placeholderTextColor="#6b6b5f"
        value={donum} onChangeText={setDonum} keyboardType="decimal-pad" />
      <Pressable style={s.dugme} onPress={kaydet}>
        <Text style={s.dugmeYazi}>Bahçe ekle</Text>
      </Pressable>
      <Pressable style={s.dugme} onPress={() => setRapor(true)}>
        <Text style={s.dugmeYazi}>Verim raporu</Text>
      </Pressable>
      <FlatList
        data={bahceler}
        keyExtractor={(b) => b.id}
        ListEmptyComponent={<Text style={s.alt}>Henüz bahçe yok. İlk bahçeyi yukarıdan ekleyin.</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.satir} onPress={() => setSecili(item)}>
            <View>
              <Text style={s.ad}>{item.name}</Text>
              <Text style={s.alt}>{item.donum ? `${item.donum} dönüm` : 'Dönüm girilmedi'}</Text>
            </View>
            <Text style={s.ad}>{item.sacks} çuval</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
