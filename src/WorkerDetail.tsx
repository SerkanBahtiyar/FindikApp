import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, FlatList, Pressable, Share, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { addPayment, addWorkDay, bugun, deleteRecord, listRecords, type Kayit } from './db/records';
import type { Worker } from './db/workers';
import DateStepper from './DateStepper';
import Edit from './Edit';
import { s, tl } from './styles';

const adlar = { gun: 'Çalışma', avans: 'Avans', odeme: 'Ödeme' };

export default function WorkerDetail({ worker, onBack }: { worker: Worker; onBack: () => void }) {
  const db = useSQLiteContext();
  const [kayitlar, setKayitlar] = useState<Kayit[]>([]);
  const [tutar, setTutar] = useState('');
  const [tarih, setTarih] = useState(bugun);
  const [duzenle, setDuzenle] = useState(false);

  const yukle = useCallback(async () => setKayitlar(await listRecords(db, worker.id)), [db, worker.id]);
  useEffect(() => { yukle(); }, [yukle]);
  useEffect(() => {
    const geri = BackHandler.addEventListener('hardwareBackPress', () => { if (duzenle) setDuzenle(false); else onBack(); return true; });
    return () => geri.remove();
  }, [onBack, duzenle]);

  const alacak = kayitlar.reduce((t, k) => t + (k.kind === 'gun' ? k.amount : -k.amount), 0);

  async function paylas() {
    const gunler = kayitlar.filter((k) => k.kind === 'gun');
    const hakedis = gunler.reduce((t, k) => t + k.amount, 0);
    await Share.share({
      message: [
        `${worker.name}, hesap dökümü (${bugun().split('-').reverse().join('.')})`,
        `Çalışılan gün: ${gunler.length}`,
        `Hak ediş: ${tl(hakedis)}`,
        `Avans ve ödemeler: ${tl(hakedis - alacak)}`,
        `Kalan alacak: ${tl(alacak)}`,
      ].join('\n'),
    });
  }

  async function calisti() {
    if (!(await addWorkDay(db, worker.id, worker.daily_wage, tarih))) {
      Alert.alert('Zaten kayıtlı', 'Bu işçinin seçili gündeki çalışması daha önce eklenmiş.');
    }
    await yukle();
  }

  async function odemeEkle(tur: 'avans' | 'odeme') {
    const kurus = Math.round(Number(tutar.replace(',', '.')) * 100);
    if (!(kurus > 0)) {
      Alert.alert('Tutar eksik', 'Tutarı yalnızca rakamla yazın.');
      return;
    }
    await addPayment(db, worker.id, kurus, tur, tarih);
    setTutar('');
    await yukle();
  }

  function sil(k: Kayit) {
    Alert.alert('Kayıt silinsin mi?', `${adlar[k.kind]}, ${tl(k.amount)}`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => { await deleteRecord(db, k); await yukle(); } },
    ]);
  }

  if (duzenle) {
    return (
      <Edit table="workers" id={worker.id} name={worker.name} value={String(worker.daily_wage / 100)}
        warning={alacak !== 0 ? `Hesap kapanmamış. Kalan alacak: ${tl(alacak)}` : 'İşçi listeden kaldırılır.'}
        onDone={onBack} onCancel={() => setDuzenle(false)} />
    );
  }

  return (
    <SafeAreaView style={s.ekran}>
      <Pressable onPress={onBack}><Text style={s.ad}>‹ İşçiler</Text></Pressable>
      <Text style={s.baslik}>{worker.name}</Text>
      <Pressable onPress={() => setDuzenle(true)}><Text style={s.ad}>Düzenle veya sil</Text></Pressable>
      <Text style={s.ad}>Kalan alacak: {tl(alacak)}</Text>
      <DateStepper date={tarih} onChange={setTarih} />
      <Pressable style={s.dugme} onPress={calisti}>
        <Text style={s.dugmeYazi}>Çalıştı olarak ekle ({tl(worker.daily_wage)})</Text>
      </Pressable>
      <TextInput style={s.girdi} placeholder="Tutar (TL)" placeholderTextColor="#6b6b5f"
        value={tutar} onChangeText={setTutar} keyboardType="decimal-pad" />
      <View style={s.yanyana}>
        <Pressable style={[s.dugme, s.esit]} onPress={() => odemeEkle('avans')}>
          <Text style={s.dugmeYazi}>Avans ver</Text>
        </Pressable>
        <Pressable style={[s.dugme, s.esit]} onPress={() => odemeEkle('odeme')}>
          <Text style={s.dugmeYazi}>Ödeme yap</Text>
        </Pressable>
      </View>
      <Pressable style={s.dugme} onPress={paylas}>
        <Text style={s.dugmeYazi}>Hesap dökümünü paylaş</Text>
      </Pressable>
      <FlatList
        data={kayitlar}
        keyExtractor={(k) => k.id}
        ListEmptyComponent={<Text style={s.alt}>Henüz kayıt yok.</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.satir} onLongPress={() => sil(item)}>
            <View>
              <Text style={s.ad}>{adlar[item.kind]}</Text>
              <Text style={s.alt}>{item.date.split('-').reverse().join('.')}</Text>
            </View>
            <Text style={s.ad}>{tl(item.amount)}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
