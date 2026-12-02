import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useGame } from '../state/store';
import { radius, space } from './theme';

const GRADE_COLOR = { A: '#3D9A3A', B: '#3A7FD9', C: '#E0A526', D: '#C0392B' } as const;
const GRADE_TEXT = {
  A: 'Excellent ! Une école modèle.',
  B: 'Très bien, quelques détails à soigner.',
  C: 'Correct, mais peut mieux faire.',
  D: 'Insuffisant… l’inspecteur fronce les sourcils.',
} as const;

/** Rapport de l'inspecteur (note A à D, détail des critères, Diamants). */
export function InspectionModal() {
  const r = useGame((s) => s.inspection);
  if (!r) return null;
  const close = () => useGame.getState().setInspection(null);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.banner}>
            <Text style={styles.bannerText}>📋 Visite de l’inspecteur</Text>
          </View>
          <View style={[styles.grade, { backgroundColor: GRADE_COLOR[r.grade] }]}>
            <Text style={styles.gradeText}>{r.grade}</Text>
          </View>
          <Text style={styles.verdict}>{GRADE_TEXT[r.grade]}</Text>
          {r.parts.map((p) => (
            <View key={p.label} style={styles.row}>
              <Text style={styles.label}>{p.label}</Text>
              <View style={styles.bar}>
                <View style={[styles.fill, { width: `${(p.score / p.max) * 100}%` }]} />
              </View>
              <Text style={styles.pts}>
                {p.score}/{p.max}
              </Text>
            </View>
          ))}
          <Text style={styles.total}>Note globale : {r.score}/100</Text>
          {r.gems ? <Text style={styles.reward}>Récompense : +{r.gems} 💎</Text> : null}
          <Pressable style={styles.btn} onPress={close}>
            <Text style={styles.btnText}>Merci, inspecteur</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: 310,
    backgroundColor: '#F3E3BF',
    borderRadius: radius.lg,
    borderWidth: 4,
    borderColor: '#5A3A22',
    alignItems: 'center',
    paddingBottom: space.md,
    overflow: 'hidden',
  },
  banner: {
    alignSelf: 'stretch',
    backgroundColor: '#5A3A22',
    paddingVertical: space.sm,
    alignItems: 'center',
  },
  bannerText: { color: '#FFF3D6', fontWeight: '900', fontSize: 17 },
  grade: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.md,
    borderWidth: 4,
    borderColor: '#FFF3D6',
  },
  gradeText: { color: '#fff', fontWeight: '900', fontSize: 36 },
  verdict: {
    fontWeight: '800',
    color: '#4A2E16',
    marginVertical: space.sm,
    textAlign: 'center',
    marginHorizontal: space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: space.md,
    marginVertical: 2,
  },
  label: { width: 120, fontSize: 11, color: '#6B4A2A', fontWeight: '700' },
  bar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#E6CFA0', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#E07B2E' },
  pts: { width: 36, fontSize: 11, fontWeight: '900', color: '#4A2E16', textAlign: 'right' },
  total: { fontWeight: '900', color: '#4A2E16', marginTop: space.sm },
  reward: { fontWeight: '900', color: '#3A7FD9', fontSize: 16 },
  btn: {
    marginTop: space.sm,
    backgroundColor: '#5FAE3A',
    borderRadius: radius.sm,
    borderBottomWidth: 3,
    borderColor: '#3D7A22',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  btnText: { color: '#fff', fontWeight: '900' },
});
