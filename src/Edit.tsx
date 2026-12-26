import { useState } from 'react';
import { Alert, Pressable, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { s } from './styles';

type Props = {
  table: 'workers' | 'orchards';
  id: string;
  name: string;
  value: string;          // yevmiye (TL) veya dönüm
  warning: string;        // silmeden önce gösterilir
  onDone: () => void;     // listeye döner
  onCancel: () => void;
};

export default function Edit({ table, id, name, value, warning, onDone, onCancel }: Props) {
  const db = useSQLiteContext();
  const [ad, setAd] = useState(name);
  const [deger, setDeger] = useState(value);
  const isci = table === 'workers';

  async function kaydet() {
    const n = deger.trim() ? Number(deger.replace(',', '.')) : null;
    // İşçide yevmiye zorunlu, bahçede dönüm isteğe bağlı.
    if (!ad.trim() || (n === null ? isci : !(n > 0))) {
      Alert.alert('Bilgi eksik', 'Adı ve sayıyı kontrol edin.');
      return;
    }
    const sutun = isci ? 'daily_wage' : 'donum';
    await db.runAsync(
      `UPDATE ${table} SET name = ?, ${sutun} = ?, updated_at = datetime('now') WHERE id = ?`,
      ad.trim(), isci ? Math.round(n! * 100) : n, id);
    onDone();
  }

  function sil() {
    Alert.alert(`${name} silinsin mi?`, warning, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => {
        await db.runAsync(
          `UPDATE ${table} SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`, id);
        onDone();
      } },
    ]);
  }

  return (
    <SafeAreaView style={s.ekran}>
      <Pressable onPress={onCancel}><Text style={s.ad}>‹ Vazgeç</Text></Pressable>
      <Text style={s.baslik}>Düzenle</Text>
      <Text style={s.alt}>{isci ? 'Ad soyad' : 'Bahçe adı'}</Text>
      <TextInput style={s.girdi} value={ad} onChangeText={setAd} />
      <Text style={s.alt}>{isci ? 'Günlük yevmiye (TL). Yeni ücret yalnızca yeni kayıtlara uygulanır.' : 'Dönüm'}</Text>
      <TextInput style={s.girdi} value={deger} onChangeText={setDeger} keyboardType="decimal-pad" />
      <Pressable style={s.dugme} onPress={kaydet}><Text style={s.dugmeYazi}>Değişiklikleri kaydet</Text></Pressable>
      <Pressable onPress={sil}><Text style={[s.ad, { color: '#a32116', textAlign: 'center', padding: 12 }]}>Sil</Text></Pressable>
    </SafeAreaView>
  );
}
