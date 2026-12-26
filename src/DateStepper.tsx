import { Pressable, Text, View } from 'react-native';
import { bugun } from './db/records';
import { s } from './styles';

function kaydir(tarih: string, gun: number) {
  const [y, a, g] = tarih.split('-').map(Number);
  const d = new Date(y, a - 1, g + gun);
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

export default function DateStepper({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const bugunMu = date >= bugun();
  return (
    <View style={[s.yanyana, { alignItems: 'center', justifyContent: 'space-between' }]}>
      <Pressable style={s.dugme} onPress={() => onChange(kaydir(date, -1))}>
        <Text style={s.dugmeYazi}>‹</Text>
      </Pressable>
      <Text style={s.ad}>{date.split('-').reverse().join('.')}{bugunMu ? ' (bugün)' : ''}</Text>
      <Pressable style={[s.dugme, bugunMu && { opacity: 0.3 }]} disabled={bugunMu} onPress={() => onChange(kaydir(date, 1))}>
        <Text style={s.dugmeYazi}>›</Text>
      </Pressable>
    </View>
  );
}
