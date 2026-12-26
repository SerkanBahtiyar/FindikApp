import { Alert, Pressable, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { exportData, importData } from './db/backup';
import { bugun } from './db/records';
import { s } from './styles';

export default function Backup({ onRestore }: { onRestore: () => void }) {
  const db = useSQLiteContext();

  async function yedekle() {
    try {
      const dosya = new File(Paths.cache, `findik-yedek-${bugun()}.json`);
      dosya.create({ overwrite: true });
      await dosya.write(await exportData(db));
      await Sharing.shareAsync(dosya.uri, { mimeType: 'application/json' });
    } catch (e) {
      Alert.alert('Yedek alınamadı', String(e));
    }
  }

  async function geriYukle() {
    try {
      const secim = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (secim.canceled) return;
      await importData(db, await new File(secim.assets[0].uri).text());
      onRestore();
      Alert.alert('Tamam', 'Yedek geri yüklendi.');
    } catch (e) {
      Alert.alert('Geri yüklenemedi', String(e));
    }
  }

  return (
    <View style={s.yanyana}>
      <Pressable style={[s.dugme, s.esit]} onPress={yedekle}>
        <Text style={s.dugmeYazi}>Yedek al</Text>
      </Pressable>
      <Pressable style={[s.dugme, s.esit]} onPress={geriYukle}>
        <Text style={s.dugmeYazi}>Yedekten yükle</Text>
      </Pressable>
    </View>
  );
}
