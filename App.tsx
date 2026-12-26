import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { migrate } from './src/db/schema';
import { addWorker, listWorkers, type Worker } from './src/db/workers';
import WorkerDetail from './src/WorkerDetail';
import Attendance from './src/Attendance';
import Orchards from './src/Orchards';
import Weather from './src/Weather';
import Summary from './src/Summary';
import { s, tl } from './src/styles';

function Isciler() {
  const db = useSQLiteContext();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [name, setName] = useState('');
  const [wage, setWage] = useState('');
  const [secili, setSecili] = useState<Worker | null>(null);
  const [yoklama, setYoklama] = useState(false);

  const yukle = useCallback(async () => setWorkers(await listWorkers(db)), [db]);
  useEffect(() => { yukle(); }, [yukle]);

  async function kaydet() {
    const tutar = Math.round(Number(wage.replace(',', '.')) * 100);
    if (!name.trim() || !(tutar > 0)) {
      Alert.alert('Eksik bilgi', 'İşçi adını ve günlük yevmiyeyi (yalnızca rakam) yazın.');
      return;
    }
    await addWorker(db, name.trim(), tutar);
    setName('');
    setWage('');
    await yukle();
  }

  const geri = useCallback(() => { setSecili(null); setYoklama(false); yukle(); }, [yukle]);
  if (secili) return <WorkerDetail worker={secili} onBack={geri} />;
  if (yoklama) return <Attendance workers={workers} onBack={geri} />;

  return (
    <SafeAreaView style={s.ekran}>
      <Text style={s.baslik}>İşçiler</Text>
      <TextInput style={s.girdi} placeholder="Ad soyad" placeholderTextColor="#6b6b5f"
        value={name} onChangeText={setName} />
      <TextInput style={s.girdi} placeholder="Günlük yevmiye (TL)" placeholderTextColor="#6b6b5f"
        value={wage} onChangeText={setWage} keyboardType="decimal-pad" />
      <Pressable style={s.dugme} onPress={kaydet}>
        <Text style={s.dugmeYazi}>İşçi ekle</Text>
      </Pressable>
      {workers.length > 0 && (
        <Pressable style={s.dugme} onPress={() => setYoklama(true)}>
          <Text style={s.dugmeYazi}>Yoklama al</Text>
        </Pressable>
      )}
      <FlatList
        data={workers}
        keyExtractor={(w) => w.id}
        ListEmptyComponent={<Text style={s.alt}>Henüz işçi yok. İlk işçiyi yukarıdan ekleyin.</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.satir} onPress={() => setSecili(item)}>
            <View>
              <Text style={s.ad}>{item.name}</Text>
              <Text style={s.alt}>Yevmiye: {tl(item.daily_wage)}</Text>
            </View>
            <Text style={s.ad}>Alacak: {tl(item.balance)}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

function Ana() {
  const [sekme, setSekme] = useState<'isci' | 'bahce' | 'ozet' | 'hava'>('isci');
  return (
    <View style={s.kok}>
      {sekme === 'isci' ? <Isciler /> : sekme === 'bahce' ? <Orchards /> : sekme === 'ozet' ? <Summary /> : <Weather />}
      <SafeAreaView edges={['bottom']} style={s.yanyana}>
        {(['isci', 'bahce', 'ozet', 'hava'] as const).map((k) => (
          <Pressable key={k} style={[s.sekme, sekme === k && s.sekmeSecili]} onPress={() => setSekme(k)}>
            <Text style={s.ad}>{{ isci: 'İşçiler', bahce: 'Bahçeler', ozet: 'Özet', hava: 'Hava' }[k]}</Text>
          </Pressable>
        ))}
      </SafeAreaView>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="findik.db" onInit={migrate}>
        <Ana />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
