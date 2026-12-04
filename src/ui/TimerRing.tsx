/**
 * Petit cercle de progression au-dessus d'un élève occupé (guichet, Chaporacle, cours),
 * comme les minuteurs des jeux idle : anneau qui se remplit, icône au centre.
 */
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { formatDuration } from './theme';

const D = 32;
const R = 12.5;
const C = 2 * Math.PI * R;

export function TimerRing({
  progress,
  icon,
  left,
}: {
  progress: number;
  icon: string;
  /** Secondes restantes (affichées sous l'anneau). */
  left?: number;
}) {
  const p = Math.max(0, Math.min(1, progress));
  const done = p > 0.97;
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Svg width={D} height={D}>
        <Circle cx={D / 2} cy={D / 2} r={R + 2.6} fill="rgba(30,18,10,0.82)" />
        <Circle
          cx={D / 2}
          cy={D / 2}
          r={R}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth={4.5}
          fill="none"
        />
        <Circle
          cx={D / 2}
          cy={D / 2}
          r={R}
          stroke={done ? '#7CE07C' : '#FFC93C'}
          strokeWidth={4.5}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${C} ${C}`}
          strokeDashoffset={C * (1 - p)}
          transform={`rotate(-90 ${D / 2} ${D / 2})`}
        />
      </Svg>
      <Text style={styles.icon}>{icon}</Text>
      {left !== undefined ? (
        <View style={styles.left}>
          <Text style={styles.leftText}>{formatDuration(Math.ceil(left))}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  left: {
    position: 'absolute',
    top: D - 3,
    paddingHorizontal: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(30,18,10,0.85)',
  },
  leftText: { fontSize: 8, fontWeight: '900', color: '#FFE9A8' },
  wrap: { width: D, height: D, alignItems: 'center', justifyContent: 'center' },
  icon: { position: 'absolute', fontSize: 14, textAlign: 'center' },
});
