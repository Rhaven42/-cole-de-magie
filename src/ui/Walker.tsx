import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { Student } from '../engine';
import { Chibi } from './Chibi';
import { TimerRing } from './TimerRing';
import { iso, route, type Anchor } from './iso';

const SIZE = 42;

/** Dernière position connue de chaque élève sur la carte (pour « Voir sur la carte »). */
export const WALKER_POS = new Map<number, { x: number; y: number }>();
/** Vitesse de marche (px de carte par seconde). */
const SPEED = 110;

function same(a: Anchor, b: Anchor): boolean {
  return a.room === b.room && Math.abs(a.g.x - b.g.x) < 0.01 && Math.abs(a.g.y - b.g.y) < 0.01;
}

/**
 * Élève sur la carte. Il suit les couloirs et passe par les portes
 * (chemin calculé par `route`), segment par segment. Purement visuel.
 */
export function Walker({
  student,
  anchor,
  sleeping,
  from,
  back = false,
  flip = false,
  sit = false,
  clip = false,
  timer,
  mood,
  favorite = false,
}: {
  /** Élève préféré : étoile au-dessus de la tête. */
  favorite?: boolean;
  /** Émoji d'humeur (attente trop longue). */
  mood?: string;
  /** Minuteur (cours, guichet…) affiché au-dessus de la tête une fois installé. */
  timer?: { progress: number; icon: string; left?: number };
  student: Student;
  anchor: Anchor;
  sleeping: boolean;
  from?: Anchor;
  back?: boolean;
  flip?: boolean;
  /** S'assoit une fois arrivé (repas). */
  sit?: boolean;
  /** Assis derrière une table : le bas du corps est caché par la table. */
  clip?: boolean;
}) {
  const [init] = useState<Anchor>(() => from ?? anchor);
  const [start] = useState(() => iso(init.g.x, init.g.y));
  const [pos] = useState(() => new Animated.ValueXY(start));
  /** Cycle de pas : -1 → 0 → 1 (balancement + petit rebond à chaque pas). */
  const [stride] = useState(() => new Animated.Value(0));
  /** Orientation pendant la marche : miroir horizontal et face/dos (sans re-rendu). */
  const [flipV] = useState(() => new Animated.Value(flip ? -1 : 1));
  const [showBack] = useState(() => new Animated.Value(back ? 1 : 0));
  /** 1 une fois assis (arrivé à table), 0 pendant la marche. */
  const [seated] = useState(() => new Animated.Value(sit && !from ? 1 : 0));
  const [arrived, setArrived] = useState(!from);
  const last = useRef<Anchor>(init);
  const here = useRef(start);
  useEffect(() => {
    const id = student.id;
    if (!WALKER_POS.has(id)) WALKER_POS.set(id, start);
    return () => {
      WALKER_POS.delete(id);
    };
  }, [student.id, start]);
  const key = `${anchor.room}|${anchor.g.x.toFixed(2)}|${anchor.g.y.toFixed(2)}`;

  const sitRef = useRef(sit);
  useEffect(() => {
    sitRef.current = sit;
    showBack.setValue(back ? 1 : 0);
    flipV.setValue(flip ? -1 : 1);
  }, [back, flip, sit, showBack, flipV]);

  useEffect(() => {
    const target: Anchor = { g: { ...anchor.g }, room: anchor.room };
    if (same(last.current, target)) return;
    const pts = route(last.current, target).map((p) => iso(p.x, p.y));
    last.current = target;
    let cancelled = false;
    let current: Animated.CompositeAnimation | null = null;
    seated.setValue(0);
    setArrived(false);
    const half = (to: number) =>
      Animated.timing(stride, {
        toValue: to,
        duration: 170,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const step = Animated.loop(Animated.sequence([half(1), half(0), half(-1), half(0)]));
    step.start();
    const go = (i: number) => {
      if (cancelled) return;
      if (i >= pts.length) {
        step.stop();
        stride.setValue(0);
        flipV.setValue(flip ? -1 : 1);
        showBack.setValue(back ? 1 : 0);
        seated.setValue(sitRef.current ? 1 : 0);
        setArrived(true);
        return;
      }
      const p = pts[i];
      const dx = p.x - here.current.x;
      const dy = p.y - here.current.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) {
        // Sprites de face : regardent en bas à gauche ; de dos : en haut à droite.
        const up = dy < 0;
        showBack.setValue(up ? 1 : 0);
        flipV.setValue(up ? (dx < 0 ? -1 : 1) : dx > 0 ? -1 : 1);
      }
      current = Animated.timing(pos, {
        toValue: p,
        duration: Math.max(30, (dist / SPEED) * 1000),
        easing: Easing.linear,
        useNativeDriver: true,
      });
      current.start(({ finished }) => {
        if (!finished) return;
        here.current = p;
        WALKER_POS.set(student.id, p);
        go(i + 1);
      });
    };
    go(0);
    return () => {
      cancelled = true;
      current?.stop();
      step.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Pas : petit rebond et léger balancement ; image « pas en avant » à chaque pas.
  const bob = stride.interpolate({ inputRange: [-1, 0, 1], outputRange: [-2, 0, -2] });
  const sway = stride.interpolate({ inputRange: [-1, 1], outputRange: ['-1.5deg', '1.5deg'] });
  const stepFrame = stride.interpolate({
    inputRange: [-1, -0.45, -0.35, 0.35, 0.45, 1],
    outputRange: [1, 1, 0, 0, 1, 1],
  });
  const standing = seated.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const front = Animated.multiply(
    standing,
    showBack.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
  );
  const backO = Animated.multiply(standing, showBack);
  const noStep = stepFrame.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.wrap, { transform: [{ translateX: pos.x }, { translateY: pos.y }] }]}
    >
      <Animated.View style={[styles.shadow, { opacity: standing }]} />
      {student.star ? <View style={styles.aura} /> : null}
      {favorite ? (
        <View style={styles.fav}>
          <Text style={styles.favText}>⭐</Text>
        </View>
      ) : null}
      <Animated.View
        style={{ transform: [{ translateY: bob }, { rotate: sway }, { scaleX: flipV }] }}
      >
        <Animated.View style={{ opacity: Animated.multiply(front, noStep) }}>
          <Chibi student={student} size={SIZE} sleeping={sleeping} />
        </Animated.View>
        {sleeping ? null : (
          <>
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(front, stepFrame) }]}
            >
              <Chibi student={student} size={SIZE} pose="walk" />
            </Animated.View>
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(backO, noStep) }]}
            >
              <Chibi student={student} size={SIZE} back />
            </Animated.View>
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(backO, stepFrame) }]}
            >
              <Chibi student={student} size={SIZE} back pose="walk" />
            </Animated.View>
          </>
        )}
      </Animated.View>
      {sit ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: seated, transform: [{ scaleX: flip ? -1 : 1 }] },
            clip ? { height: SIZE * 0.72, overflow: 'hidden' } : null,
          ]}
        >
          <Chibi student={student} size={SIZE} back={back} pose="sit" />
        </Animated.View>
      ) : null}
      {sleeping ? <Text style={styles.zzz}>z</Text> : null}
      {mood && arrived && !timer ? (
        <View style={styles.mood}>
          <Text style={styles.moodText}>{mood}</Text>
        </View>
      ) : null}
      {timer && arrived ? (
        <View style={styles.timer}>
          <TimerRing progress={timer.progress} icon={timer.icon} left={timer.left} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fav: { position: 'absolute', top: -4, left: -10 },
  favText: { fontSize: 15, textShadowColor: '#7A4A12', textShadowRadius: 3 },
  wrap: { position: 'absolute', left: -SIZE / 2, top: -SIZE, width: SIZE, height: SIZE },
  shadow: {
    position: 'absolute',
    bottom: -2,
    left: 3,
    width: SIZE - 6,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  aura: {
    position: 'absolute',
    bottom: -4,
    left: -2,
    width: SIZE + 4,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,214,80,0.45)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,200,40,0.9)',
  },
  timer: { position: 'absolute', top: -30, left: SIZE / 2 - 16 },
  mood: {
    position: 'absolute',
    top: -26,
    left: SIZE / 2 - 13,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1.5,
    borderColor: '#C0392B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodText: { fontSize: 16 },
  zzz: {
    position: 'absolute',
    top: -10,
    right: -6,
    color: '#CFE3FF',
    fontWeight: '900',
    fontStyle: 'italic',
    fontSize: 11,
  },
});
