import { StyleSheet } from 'react-native';

export const tl = (kurus: number) => `${(kurus / 100).toLocaleString('tr-TR')} TL`;

export const s = StyleSheet.create({
  ekran: { flex: 1, padding: 20, gap: 12, backgroundColor: '#f3f6ee' },
  baslik: { fontSize: 30, fontWeight: '700', color: '#2f4a1f' },
  girdi: { borderWidth: 1, borderColor: '#9aa889', borderRadius: 8, padding: 14, fontSize: 17, backgroundColor: '#fff', color: '#1d1d17' },
  dugme: { backgroundColor: '#7a4a21', borderRadius: 8, padding: 16, alignItems: 'center' },
  dugmeYazi: { color: '#fff', fontSize: 17, fontWeight: '600' },
  satir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: '#cdd6c0' },
  ad: { fontSize: 17, color: '#1d1d17' },
  kok: { flex: 1, backgroundColor: '#f3f6ee' },
  sekme: { flex: 1, alignItems: 'center', padding: 16, borderTopWidth: 3, borderColor: 'transparent' },
  sekmeSecili: { borderColor: '#7a4a21' },
  yanyana: { flexDirection: 'row', gap: 12 },
  esit: { flex: 1 },
  alt: { fontSize: 14, color: '#5c5c50' },
});
