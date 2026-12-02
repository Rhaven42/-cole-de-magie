import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TALENTS } from '../data/talents';
import { learnTalent, talentLevel, talentPointsEarned, talentPointsFree } from '../engine';
import { useGame, useTick } from '../state/store';
import { radius, space } from '../ui/theme';

/** Talents du directeur : bonus permanents, 1 point par niveau. */
export function Talents() {
  useTick();
  const game = useGame((s) => s.game);
  const store = useGame.getState();
  const free = talentPointsFree(game);
  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.points}>
        <Text style={styles.pointsBig}>🎩 {free}</Text>
        <Text style={styles.pointsText}>
          point{free > 1 ? 's' : ''} de talent à dépenser ({talentPointsEarned(game)} gagnés)
        </Text>
        <Text style={styles.pointsHint}>
          +1 point par élève diplômé, et +1 tous les 3 paliers de succès récupérés.
        </Text>
      </View>
      {TALENTS.map((t) => {
        const lvl = talentLevel(game, t.id);
        const max = lvl >= t.maxLevel;
        return (
          <View key={t.id} style={styles.card}>
            <Text style={styles.icon}>{t.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{t.name}</Text>
              <Text style={styles.effect}>
                {lvl > 0 ? `Actuel : ${t.text(lvl)}` : 'Pas encore appris'}
                {max ? '' : ` → ${t.text(lvl + 1)}`}
              </Text>
              <View style={styles.pips}>
                {Array.from({ length: t.maxLevel }, (_, i) => (
                  <View key={i} style={[styles.pip, i < lvl && styles.pipOn]} />
                ))}
              </View>
            </View>
            {max ? (
              <Text style={styles.max}>★ Max</Text>
            ) : (
              <Pressable
                style={[styles.btn, free < 1 && styles.btnOff]}
                onPress={free >= 1 ? () => store.learnTalent(t.id) : undefined}
              >
                <Text style={styles.btnText}>Apprendre</Text>
                <Text style={styles.btnSub}>🎩 1</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  points: {
    backgroundColor: '#3E3466',
    borderRadius: radius.md,
    padding: space.md,
    alignItems: 'center',
  },
  pointsBig: { color: '#FFD86B', fontWeight: '900', fontSize: 30 },
  pointsText: { color: '#FFF3D6', fontWeight: '800' },
  pointsHint: { color: '#B9B0D9', fontSize: 12, textAlign: 'center', marginTop: 4 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: '#F3E3BF',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: '#D8BE8A',
    padding: space.sm,
  },
  icon: { fontSize: 30 },
  name: { fontWeight: '900', color: '#4A2E16', fontSize: 15 },
  effect: { color: '#6B4A2A', fontSize: 12 },
  pips: { flexDirection: 'row', gap: 4, marginTop: 4 },
  pip: { width: 18, height: 8, borderRadius: 4, backgroundColor: '#D8BE8A' },
  pipOn: { backgroundColor: '#7A4FC0' },
  btn: {
    backgroundColor: '#7A4FC0',
    borderRadius: radius.sm,
    borderBottomWidth: 3,
    borderColor: '#4E2F86',
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  btnOff: { backgroundColor: '#9A9EA2', borderColor: '#73777B' },
  btnText: { color: '#fff', fontWeight: '900' },
  btnSub: { color: '#F0E6FF', fontWeight: '800', fontSize: 12 },
  max: { color: '#C77A10', fontWeight: '900' },
});
