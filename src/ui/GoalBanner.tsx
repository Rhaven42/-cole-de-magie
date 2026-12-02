import { Pressable, StyleSheet, Text, View } from 'react-native';
import { currentGoal, type GameState } from '../engine';
import type { Metric } from '../data/goals';
import { annexPoint } from './annexLayout';
import { MAP_VIEW } from './DecorEditor';
import { iso } from './iso';
import { treeScreenPos } from './MagicTree';
import { surprisePoint } from './SurpriseBubble';

/** Point de la carte à montrer pour un objectif (null : rien de précis à montrer). */
function focusPoint(m: Metric, game: GameState): { x: number; y: number } | null {
  if (m === 'treeHarvests') return treeScreenPos();
  if (m === 'annexLevels') {
    const p = annexPoint('baguettes');
    return p ? iso(p.x, p.y) : null;
  }
  if (m === 'eventsCaught' && game.surprise) return surprisePoint(game.surprise.stationId);
  return null;
}
import { useGame } from '../state/store';
import { formatNumber, radius } from './theme';

/** Objectif guidé en cours, en haut de la carte : progression, puis « Récupérer ». */
export function GoalBanner() {
  const game = useGame((s) => s.game);
  useGame((s) => s.rev);
  const c = currentGoal(game);
  if (!c) return null;
  const { goal, value, done } = c;
  const reward = [
    goal.reward.coins ? `${formatNumber(goal.reward.coins)} 💰` : '',
    goal.reward.gems ? `${goal.reward.gems} 💎` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Pressable
      style={[styles.wrap, done && styles.done]}
      onPress={done ? () => useGame.getState().claimGoal() : undefined}
      accessibilityRole={done ? 'button' : undefined}
    >
      <Text style={styles.icon}>{done ? '🎁' : '📜'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.text} numberOfLines={1}>
          {goal.text}
        </Text>
        {done ? (
          <Text style={styles.claim}>Touche pour récupérer {reward}</Text>
        ) : (
          <View style={styles.row}>
            <View style={styles.bar}>
              <View style={[styles.fill, { width: `${(value / goal.target) * 100}%` }]} />
            </View>
            <Text style={styles.count}>
              {formatNumber(value)}/{formatNumber(goal.target)}
            </Text>
          </View>
        )}
      </View>
      {!done && focusPoint(goal.metric, game) ? (
        <Pressable
          style={styles.show}
          onPress={() => {
            const p = focusPoint(goal.metric, game);
            if (p) MAP_VIEW.focus(p.x, p.y - 40);
          }}
          accessibilityLabel="Montrer sur la carte"
        >
          <Text style={styles.showText}>👁 Voir</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 250,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(43,26,14,0.88)',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: '#C9A25A',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  done: { backgroundColor: '#5FAE3A', borderColor: '#FFD86B' },
  icon: { fontSize: 20 },
  text: { color: '#FFF3D6', fontWeight: '800', fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  bar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: '#FFD86B' },
  count: { color: '#FFD86B', fontSize: 10, fontWeight: '800' },
  show: { backgroundColor: '#C9A25A', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  showText: { color: '#2B1A0E', fontWeight: '900', fontSize: 11 },
  claim: { color: '#FFF', fontWeight: '900', fontSize: 11 },
});
