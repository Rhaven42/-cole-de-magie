/**
 * Diplômé·es qui quittent l'école : ils sortent de la Salle des Examens dans la tenue
 * de leur métier, traversent les couloirs jusqu'au portail, puis disparaissent.
 */
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { SPRITES, type SpriteName } from '../assets';
import { CAREERS, type CareerId } from '../data/progression';
import { PLOTS } from '../data/layout';
import { useGame } from '../state/store';
import { gatePoint, iso, roomSize, route, stationOrigin } from './iso';

const SIZE = 46;
const SPEED = 90;

export function careerSprite(career: CareerId, variant = 0): SpriteName | null {
  const n = `career-${career}-${variant % 2}` as SpriteName;
  return n in SPRITES ? n : null;
}

function Graduate({ career, variant }: { career: CareerId; variant: number }) {
  const [pos] = useState(() => new Animated.ValueXY({ x: -999, y: -999 }));
  const [fade] = useState(() => new Animated.Value(0));
  const [step] = useState(() => new Animated.Value(0));
  const [face] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!PLOTS.exam) return undefined;
    const o = stationOrigin('exam');
    if (!o) return undefined;
    const { w, h } = roomSize('exam');
    const from = { x: o.x + w / 2, y: o.y + h / 2 };
    const pts = route({ g: from, room: 'exam' }, { g: gatePoint(), room: null }).map((p) =>
      iso(p.x, p.y),
    );
    let here = iso(from.x, from.y);
    pos.setValue(here);
    const legs: Animated.CompositeAnimation[] = [
      Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
    ];
    for (const p of pts) {
      const dx = p.x - here.x;
      const d = Math.hypot(dx, p.y - here.y);
      if (d < 1) continue;
      legs.push(
        Animated.timing(face, { toValue: dx > 0 ? -1 : 1, duration: 0, useNativeDriver: true }),
        Animated.timing(pos, {
          toValue: p,
          duration: (d / SPEED) * 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      here = p;
    }
    legs.push(Animated.timing(fade, { toValue: 0, duration: 900, useNativeDriver: true }));
    const walk = Animated.sequence(legs);
    const bob = Animated.loop(
      Animated.sequence([
        Animated.timing(step, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(step, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]),
    );
    walk.start();
    bob.start();
    return () => {
      walk.stop();
      bob.stop();
    };
  }, [pos, fade, step, face]);
  const name = careerSprite(career, variant);
  if (!name) return null;
  const d = SPRITES[name];
  const w = (SIZE * d.w) / d.h;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          opacity: fade,
          transform: [{ translateX: pos.x }, { translateY: pos.y }],
        },
      ]}
    >
      <View style={styles.tag}>
        <Text style={styles.tagText}>🎓 {CAREERS[career].icon}</Text>
      </View>
      <Animated.View
        style={{
          transform: [
            { translateY: step.interpolate({ inputRange: [0, 1], outputRange: [0, -2.5] }) },
            { scaleX: face },
          ],
        }}
      >
        <Image
          source={d.src}
          style={{ width: w, height: SIZE, alignSelf: 'center' }}
          resizeMode="contain"
        />
      </Animated.View>
    </Animated.View>
  );
}

export function GraduateParade() {
  const parade = useGame((s) => s.parade);
  const clock = useGame((s) => s.clock);
  return (
    <>
      {parade
        .filter((p) => clock - p.born < 60_000)
        .map((p) => (
          <Graduate key={p.key} career={p.career} variant={p.variant} />
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: -SIZE / 2,
    top: -SIZE - 14,
    width: SIZE,
    alignItems: 'center',
  },
  tag: {
    backgroundColor: 'rgba(43,26,14,0.85)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFD86B',
    paddingHorizontal: 4,
    marginBottom: 1,
  },
  tagText: { fontSize: 9, color: '#FFD86B', fontWeight: '900' },
});
