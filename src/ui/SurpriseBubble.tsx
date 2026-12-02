import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { PLOTS } from '../data/layout';
import { SURPRISES } from '../data/surprises';
import type { CourseId } from '../data/courses';
import type { GameState } from '../engine';
import { iso, roomOrigin, roomSize, type Pt } from './iso';

/** Point (carte) de la bulle d'un événement : au-dessus du centre de la salle. */
export function surprisePoint(stationId: string): Pt | null {
  const def = PLOTS[stationId];
  if (!def) return null;
  const o = roomOrigin(def);
  const { w, h } = roomSize(stationId);
  const c = iso(o.x + w / 2, o.y + h / 2);
  return { x: c.x, y: c.y - 70 };
}

/** Bulle d'événement surprise qui sautille au-dessus de la salle. */
export function SurpriseBubble({ game }: { game: GameState }) {
  const sp = game.surprise;
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 450,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);
  if (!sp || sp.until <= game.time) return null;
  const st = game.stations[sp.stationId];
  const p = surprisePoint(sp.stationId);
  if (!st?.courseId || !p) return null;
  const def = SURPRISES[st.courseId as CourseId];
  const left = Math.max(0, Math.ceil(sp.until - game.time));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          left: p.x - 60,
          top: p.y - 30,
          transform: [
            { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
          ],
        },
      ]}
    >
      <Text style={styles.icon}>{def.icon}</Text>
      <Text style={styles.text}>{def.text}</Text>
      <Text style={styles.timer}>Touche vite ! {left}s</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    width: 120,
    alignItems: 'center',
    backgroundColor: '#FFF6DA',
    borderRadius: 14,
    borderWidth: 3,
    borderColor: '#E07B2E',
    paddingVertical: 4,
  },
  icon: { fontSize: 24 },
  text: { fontSize: 10, fontWeight: '900', color: '#4A2E16', textAlign: 'center' },
  timer: { fontSize: 9, fontWeight: '800', color: '#C0392B' },
});
