import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import Backup from './Backup';
import { addExpense, addSale, deleteMove, laborTotal, listMoves, type Hareket } from './db/summary';
import { s, tl } from './styles';

const sayi = (t: string) => Number(t.replace(',', '.'));

export default function Summary() {
  const db = useSQLiteContext();
  const [hareketler, setHareketler] = useState<Hareket[]>([]);
  const [iscilik, setIscilik] = useState(0);
  const [kategori, setKategori] = useState('');
  const [tutar, setTutar] = useState('');
  const [kg, setKg] = useState('');
  const [fiyat, setFiyat] = useState('');

  const yukle = useCallback(async () => {
    setHareketler(await listMoves(db));
    setIscilik(await laborTotal(db));
  }, [db]);
  useEffect(() => { yukle(); }, [yukle]);

  const topla = (k: Hareket['kind']) => hareketler.reduce((t, h) => t + (h.kind === k ? h.amount : 0), 0);
  const gelir = topla('satis');
  const masraf = topla('masraf');
  const net = gelir - masraf - iscilik;

  async function masrafEkle() {
    const kurus = Math.round(sayi(tutar) * 100);
    if (!kategori.trim() || !(kurus > 0)) {
      Alert.alert('Bilgi eksik', 'Masrafın adını ve tutarını yazın.');
      return;
    }
    await addExpense(db, kategori.trim(), kurus);
    setKategori('');
    setTutar('');
    await yukle();
  }

  async function satisEkle() {
    const k = sayi(kg);
    const f = Math.round(sayi(fiyat) * 100);
    if (!(k > 0) || !(f > 0)) {
      Alert.alert('Bilgi eksik', 'Kiloyu ve kilo fiyatını yazın.');
      return;
    }
    await addSale(db, k, f);
    setKg('');
    setFiyat('');
    await yukle();
  }

  function sil(h: Hareket) {
    Alert.alert('Kayıt silinsin mi?', `${h.title}, ${tl(h.amount)}`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => { await deleteMove(db, h); await yukle(); } },
    ]);
  }

  const girdi = (ipucu: string, deger: string, degistir: (t: string) => void, rakam = true) => (
    <TextInput style={[s.girdi, s.esit]} placeholder={ipucu} placeholderTextColor="#6b6b5f"
      value={deger} onChangeText={degistir} keyboardType={rakam ? 'decimal-pad' : 'default'} />
  );

  const ust = (
    <View style={{ gap: 12 }}>
      <Text style={s.baslik}>{new Date().getFullYear()} sezonu</Text>
      <Text style={s.ad}>Satış geliri: {tl(gelir)}</Text>
      <Text style={s.ad}>İşçilik: {tl(iscilik)}</Text>
      <Text style={s.ad}>Diğer masraflar: {tl(masraf)}</Text>
      <Text style={s.baslik}>{net < 0 ? 'Zarar' : 'Kâr'}: {tl(Math.abs(net))}</Text>
      <View style={s.yanyana}>
        {girdi('Masraf adı', kategori, setKategori, false)}
        {girdi('Tutar (TL)', tutar, setTutar)}
      </View>
      <Pressable style={s.dugme} onPress={masrafEkle}><Text style={s.dugmeYazi}>Masraf ekle</Text></Pressable>
      <View style={s.yanyana}>
        {girdi('Satılan kg', kg, setKg)}
        {girdi('Kg fiyatı (TL)', fiyat, setFiyat)}
      </View>
      <Pressable style={s.dugme} onPress={satisEkle}><Text style={s.dugmeYazi}>Satış ekle</Text></Pressable>
      <Backup onRestore={yukle} />
    </View>
  );

  return (
    <SafeAreaView style={s.ekran}>
      <FlatList
        data={hareketler}
        keyExtractor={(h) => h.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={ust}
        ListEmptyComponent={<Text style={s.alt}>Henüz masraf veya satış yok.</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.satir} onLongPress={() => sil(item)}>
            <View>
              <Text style={s.ad}>{item.title}</Text>
              <Text style={s.alt}>{item.date.split('-').reverse().join('.')}</Text>
            </View>
            <Text style={s.ad}>{item.kind === 'satis' ? '+' : '-'}{tl(item.amount)}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
