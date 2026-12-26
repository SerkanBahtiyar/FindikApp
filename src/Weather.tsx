import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Location from 'expo-location';
import { s } from './styles';

type Gun = { date: string; max: number; min: number; yagis: number; olasilik: number };
type Veri = { alindi: string; gunler: Gun[] };

// İnternet yokken son tahmin bu dosyadan gösterilir.
const onbellek = () => new File(Paths.document, 'hava.json');

const yagisli = (g: Gun) => g.olasilik >= 50 || g.yagis >= 1;
const gunAdi = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

async function indir(): Promise<Veri> {
  const izin = await Location.requestForegroundPermissionsAsync();
  if (!izin.granted) throw new Error('Konum izni verilmedi. Telefon ayarlarından izin verin.');
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  // Yaklaşık konum yeterli, iki ondalığa yuvarlanır.
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude.toFixed(2)}&longitude=${coords.longitude.toFixed(2)}`
    + '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto&forecast_days=7';
  const cevap = await fetch(url);
  if (!cevap.ok) throw new Error('Hava durumu alınamadı.');
  const { daily: d } = await cevap.json();
  return {
    alindi: new Date().toLocaleString('tr-TR'),
    gunler: d.time.map((date: string, i: number) => ({
      date, max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
      yagis: d.precipitation_sum[i] ?? 0, olasilik: d.precipitation_probability_max[i] ?? 0,
    })),
  };
}

export default function Weather() {
  const [veri, setVeri] = useState<Veri | null>(null);
  const [durum, setDurum] = useState('');

  const yenile = useCallback(async () => {
    setDurum('Güncelleniyor…');
    try {
      const yeni = await indir();
      setVeri(yeni);
      const dosya = onbellek();
      dosya.create({ overwrite: true });
      await dosya.write(JSON.stringify(yeni));
      setDurum('');
    } catch (e) {
      setDurum(`Güncellenemedi: ${e instanceof Error ? e.message : e}`);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (onbellek().exists) setVeri(JSON.parse(await onbellek().text()));
      } catch {
        // Bozuk önbellek yok sayılır.
      }
      await yenile();
    })();
  }, [yenile]);

  // Uyarı için bugün dahil ilk 3 güne bakılır.
  const uyari = veri?.gunler.slice(0, 3).find(yagisli);

  return (
    <SafeAreaView style={s.ekran}>
      <Text style={s.baslik}>Hava durumu</Text>
      <Pressable style={s.dugme} onPress={yenile}><Text style={s.dugmeYazi}>Yenile</Text></Pressable>
      {durum ? <Text style={s.alt}>{durum}</Text> : null}
      <ScrollView>
        {veri && (
          <>
            <Text style={s.alt}>Son güncelleme: {veri.alindi}</Text>
            {uyari && (
              <Text style={[s.ad, { color: '#a32116', paddingVertical: 10 }]}>
                Yağış bekleniyor: {gunAdi(uyari.date)}. Harmandaki fındığı korumaya hazır olun.
              </Text>
            )}
            {veri.gunler.map((g) => (
              <View key={g.date} style={s.satir}>
                <View>
                  <Text style={s.ad}>{gunAdi(g.date)}</Text>
                  <Text style={s.alt}>Yağış ihtimali %{g.olasilik}, {g.yagis} mm</Text>
                </View>
                <Text style={s.ad}>{Math.round(g.min)}° / {Math.round(g.max)}°</Text>
              </View>
            ))}
            <Text style={s.alt}>Veri: Open-Meteo.com</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
