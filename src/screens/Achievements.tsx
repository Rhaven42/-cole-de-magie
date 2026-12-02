import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ACHIEVEMENT_GEMS, ACHIEVEMENTS, TIER_NAMES } from '../data/goals';
import { achievementState } from '../engine';
import { useGame, useTick } from '../state/store';
import { formatNumber, radius, space } from '../ui/theme';

const TIER_COLOR = ['#B87333', '#AEB6BF', '#E0A526'];

/** Succès : trois paliers (bronze, argent, or) par succès, avec des Diamants à récupérer. */
export function Achievements() {
  useTick();
  const game = useGame((s) => s.game);
  const store = useGame.getState();
  return (
    <View style={{ gap: space.sm }}>
      <Text style={styles.intro}>
        Chaque succès a trois paliers : bronze, argent et or. Récupère les Diamants à chaque palier.
      </Text>
      {ACHIEVEMENTS.map((a) => {
        const s = achievementState(game, a.id);
        const can = s.reached > s.claimed;
        const all = s.claimed >= 3;
        const target = a.tiers[Math.min(s.claimed, 2)];
        return (
          <View key={a.id} style={styles.card}>
            <Text style={styles.icon}>{a.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{a.name}</Text>
              <View style={styles.medals}>
                {TIER_NAMES.map((n, i) => (
                  <View
                    key={n}
                    style={[
                      styles.medal,
                      { borderColor: TIER_COLOR[i] },
                      i < s.claimed && { backgroundColor: TIER_COLOR[i] },
                    ]}
                  >
                    <Text style={[styles.medalText, i < s.claimed && { color: '#fff' }]}>
                      {formatNumber(a.tiers[i])}
                    </Text>
                  </View>
                ))}
              </View>
              {all ? (
                <Text style={styles.doneText}>★ Tous les paliers obtenus</Text>
              ) : (
                <View style={styles.bar}>
                  <View
                    style={[styles.fill, { width: `${Math.min(100, (s.value / target) * 100)}%` }]}
                  />
                  <Text style={styles.barText}>
                    {formatNumber(Math.min(s.value, target))} / {formatNumber(target)}
                  </Text>
                </View>
              )}
            </View>
            {can ? (
              <Pressable style={styles.btn} onPress={() => store.claimAchievement(a.id)}>
                <Text style={styles.btnText}>{TIER_NAMES[s.claimed]}</Text>
                <Text style={styles.btnSub}>+{ACHIEVEMENT_GEMS[s.claimed]} 💎</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { color: '#6B4A2A', fontSize: 13 },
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
  medals: { flexDirection: 'row', gap: 4, marginVertical: 3 },
  medal: { borderWidth: 2, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  medalText: { fontSize: 10, fontWeight: '900', color: '#4A2E16' },
  bar: {
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E6CFA0',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#E07B2E' },
  barText: { fontSize: 10, fontWeight: '900', color: '#4A2E16', marginLeft: 6 },
  doneText: { color: '#C77A10', fontWeight: '900', fontSize: 12 },
  btn: {
    backgroundColor: '#3A9FD9',
    borderRadius: radius.sm,
    borderBottomWidth: 3,
    borderColor: '#24699C',
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '900' },
  btnSub: { color: '#E8F7FF', fontWeight: '800', fontSize: 12 },
});
