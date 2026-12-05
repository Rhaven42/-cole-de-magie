/**
 * Vie de l'école : animations d'ambiance purement visuelles (natives, en boucle).
 * Nuages qui passent, hiboux qui volent, chat qui fait sa ronde dans les couloirs,
 * vapeur des chaudrons, feu de cheminée, fontaine, et lumières la nuit.
 */
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { SPRITES } from '../assets';
import { HALL_ROWS, HALL_X0, PLOT, ZONE1_ROW } from '../data/layout';
import type { GameState } from '../engine';
import {
  CORRIDOR_X,
  CORRIDOR_Y,
  fountainPoint,
  iso,
  MAP_H,
  MAP_W,
  seatPos,
  stationOrigin,
  type Pt,
} from './iso';

function useLoop(duration: number, delay = 0, easing = Easing.linear) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration, easing, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [v, duration, delay, easing]);
  return v;
}

/** Ombre de nuage qui traverse lentement la carte. */
function Cloud({
  y,
  duration,
  delay,
  scale,
}: {
  y: number;
  duration: number;
  delay: number;
  scale: number;
}) {
  const v = useLoop(duration, delay);
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [-500, MAP_W + 200] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.cloud, { top: y, transform: [{ translateX: x }, { scale }] }]}
    >
      <View style={[styles.puff, { left: 0, top: 30, width: 220, height: 90 }]} />
      <View style={[styles.puff, { left: 120, top: 0, width: 240, height: 120 }]} />
      <View style={[styles.puff, { left: 280, top: 40, width: 200, height: 80 }]} />
    </Animated.View>
  );
}

/** Hibou qui traverse le ciel de l'école en battant des ailes (léger balancement). */
function Owl({ y, duration, delay }: { y: number; duration: number; delay: number }) {
  const v = useLoop(duration, delay);
  const bob = useLoop(700, 0, Easing.inOut(Easing.sin));
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [MAP_W + 60, -120] });
  const dy = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -10, 0] });
  const d = SPRITES.owlFly;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', top: y, transform: [{ translateX: x }, { translateY: dy }] }}
    >
      <Image
        source={d.src}
        style={{ width: 26, height: (26 * d.h) / d.w, transform: [{ rotate: '-12deg' }] }}
      />
    </Animated.View>
  );
}

/** Le chat de l'école fait sa ronde le long des couloirs. */
function Cat() {
  const [pos] = useState(() => {
    const p = iso(CORRIDOR_X[1], CORRIDOR_Y[1]);
    return new Animated.ValueXY(p);
  });
  useEffect(() => {
    const loop: Pt[] = [
      { x: CORRIDOR_X[1], y: CORRIDOR_Y[1] },
      { x: CORRIDOR_X[4], y: CORRIDOR_Y[1] },
      { x: CORRIDOR_X[4], y: CORRIDOR_Y[3] },
      { x: CORRIDOR_X[2], y: CORRIDOR_Y[3] },
      { x: CORRIDOR_X[2], y: CORRIDOR_Y[2] },
      { x: CORRIDOR_X[1], y: CORRIDOR_Y[2] },
    ].map((g) => iso(g.x, g.y));
    const steps = loop.map((p, i) => {
      const prev = loop[(i + loop.length - 1) % loop.length];
      const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
      return Animated.sequence([
        Animated.timing(pos, {
          toValue: p,
          duration: (dist / 28) * 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.delay(i % 2 ? 2500 : 600),
      ]);
    });
    const anim = Animated.loop(Animated.sequence(steps));
    anim.start();
    return () => anim.stop();
  }, [pos]);
  const d = SPRITES.cat;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -9,
        top: -20,
        transform: [{ translateX: pos.x }, { translateY: pos.y }],
      }}
    >
      <Image source={d.src} style={{ width: 18, height: (18 * d.h) / d.w }} />
    </Animated.View>
  );
}

/** Bouffée de vapeur au-dessus d'un chaudron. */
function Steam({ p, delay }: { p: Pt; delay: number }) {
  const v = useLoop(2200, delay, Easing.out(Easing.quad));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.steam,
        {
          left: p.x - 5,
          top: p.y - 30,
          opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.55, 0] }),
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -26] }) },
            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.6] }) },
          ],
        },
      ]}
    />
  );
}

/** Bulle qui monte à la surface du chaudron puis éclate. */
function Bubble({ p, delay, dx, size }: { p: Pt; delay: number; dx: number; size: number }) {
  const v = useLoop(1300, delay, Easing.out(Easing.quad));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: p.x + dx - size / 2,
        top: p.y - 22,
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1,
        borderColor: '#D8FFB0',
        backgroundColor: 'rgba(140,255,110,0.55)',
        opacity: v.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [2, -9] }) },
          { scale: v.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0.5, 1, 1.8] }) },
        ],
      }}
    />
  );
}

/** Remous à la surface du chaudron : reflet qui tourne lentement. */
function Swirl({ p }: { p: Pt }) {
  const v = useLoop(2600);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: p.x - 9,
        top: p.y - 24,
        width: 18,
        height: 7,
        borderRadius: 9,
        borderTopWidth: 2,
        borderColor: 'rgba(230,255,200,0.75)',
        transform: [
          { scaleY: 0.5 },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    />
  );
}

/** Chaudron qui bouillonne : remous et bulles. */
function Brew({ p, seed }: { p: Pt; seed: number }) {
  return (
    <>
      <Swirl p={p} />
      <Bubble p={p} delay={seed * 230} dx={-5} size={4} />
      <Bubble p={p} delay={seed * 230 + 450} dx={3} size={5} />
      <Bubble p={p} delay={seed * 230 + 900} dx={-1} size={3} />
    </>
  );
}

/** Explosion de chaudron : éclair, étincelles vertes, fumée qui s'élève (en boucle tant que la salle est fermée). */
export function Explosion({ p }: { p: Pt }) {
  const flash = useLoop(1400, 0, Easing.out(Easing.cubic));
  const smoke = useLoop(2400, 200, Easing.out(Easing.quad));
  const sparks = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: p.x, top: p.y - 30 }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: -40,
          top: -40,
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: '#FFF2A8',
          opacity: flash.interpolate({ inputRange: [0, 0.15, 0.6], outputRange: [0.9, 0.7, 0] }),
          transform: [
            { scale: flash.interpolate({ inputRange: [0, 1], outputRange: [0.2, 2.2] }) },
          ],
        }}
      />
      {sparks.map((a, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: -3,
            top: -3,
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: i % 2 ? '#7CFF6A' : '#FFD86B',
            opacity: flash.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.8, 0] }),
            transform: [
              {
                translateX: flash.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, Math.cos(a) * 58],
                }),
              },
              {
                translateY: flash.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, Math.sin(a) * 34 - 10],
                }),
              },
            ],
          }}
        />
      ))}
      {[-22, -6, 10, 24].map((dx, i) => (
        <Animated.View
          key={`s${i}`}
          style={{
            position: 'absolute',
            left: dx - 14,
            top: -14,
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: i % 2 ? '#5E6B55' : '#7D8A70',
            opacity: smoke.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.75, 0] }),
            transform: [
              {
                translateY: smoke.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -50 - i * 6],
                }),
              },
              { scale: smoke.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.9] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** Bougie qui flotte et oscille doucement au-dessus des tables de la cantine. */
function FloatingCandle({ p, delay }: { p: Pt; delay: number }) {
  const v = useLoop(2600 + (delay % 5) * 300, delay, Easing.inOut(Easing.sin));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: p.x - 2,
        top: p.y,
        alignItems: 'center',
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -5, 0] }) },
        ],
      }}
    >
      <View style={styles.candleGlow} />
      <View style={styles.candleFlame} />
      <View style={styles.candleStick} />
    </Animated.View>
  );
}

/** Lueur qui vacille (cheminée, bougies). */
function Flicker({ p, size, color }: { p: Pt; size: number; color: string }) {
  const v = useLoop(900, 0, Easing.inOut(Easing.sin));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: p.x - size / 2,
        top: p.y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.18, 0.34, 0.18] }),
      }}
    />
  );
}

/** Reflets sur l'eau de la fontaine. */
function Sparkle({ p, delay }: { p: Pt; delay: number }) {
  const v = useLoop(1600, delay);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sparkle,
        {
          left: p.x - 2,
          top: p.y - 2,
          opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.9, 0] }),
        },
      ]}
    />
  );
}

/** Papillon qui voltige en huit autour d'un massif fleuri. */
function Butterfly({ p, color, delay }: { p: Pt; color: string; delay: number }) {
  const v = useLoop(5200 + (delay % 1700), delay);
  const flap = useLoop(260, 0);
  const dx = v.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, 16, 0, -16, 0],
  });
  const dy = v.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, -8, -2, -10, 0],
  });
  const sx = flap.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.25, 1] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: p.x - 4,
        top: p.y - 22,
        flexDirection: 'row',
        transform: [{ translateX: dx }, { translateY: dy }, { scaleX: sx }],
      }}
    >
      <View style={[styles.wing, { backgroundColor: color }]} />
      <View style={[styles.wing, { backgroundColor: color }]} />
    </Animated.View>
  );
}

/** Luciole qui clignote doucement au-dessus de la mare. */
function Firefly({ p, delay }: { p: Pt; delay: number }) {
  const v = useLoop(2600, delay, Easing.inOut(Easing.sin));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.firefly,
        {
          left: p.x - 3,
          top: p.y - 3,
          opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.1, 1, 0.1] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }],
        },
      ]}
    />
  );
}

/** Points du décor de la Zone 1 (grille absolue) où vit la petite faune. */
const SX0 = PLOT.margin;
const SY0 = PLOT.margin + PLOT.top;
const SZ = SY0 + ZONE1_ROW * (PLOT.size + PLOT.gap);
const FLOWER_SPOTS: [number, number][] = [
  [SX0 - 15, SZ + 27],
  [SX0 - 15, SZ + 35],
  [SX0 - 4.5, SZ + 56.5],
  [SX0 - 1.4, SZ + 32.5],
  [SX0 + 9, SY0 - 2],
];
const BUTTERFLY_COLORS = ['#F6D55C', '#F28FB1', '#8FD3F4', '#C9A2F2', '#FFFFFF'];

export function Ambient({ game }: { game: GameState }) {
  const potions = game.stations['course-potions'];
  const po = stationOrigin('course-potions');
  const hall = stationOrigin('hall');
  const fp = fountainPoint();
  const gc = iso(fp.x, fp.y);
  return (
    <>
      {potions && po
        ? potions.seats.slice(0, 6).map((seat, i) => {
            const sp = seatPos('course', i, seat.pos);
            const cp = iso(po.x + sp.x, po.y + sp.y);
            return (
              <View key={`st${i}`} pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Steam p={cp} delay={i * 450} />
                <Brew p={cp} seed={i} />
              </View>
            );
          })
        : null}
      {hall ? (
        <>
          <Flicker
            p={{
              x: iso(hall.x + 12.5, hall.y + 0.9).x,
              y: iso(hall.x + 12.5, hall.y + 0.9).y - 34,
            }}
            size={150}
            color="#FF9A3C"
          />
          {[
            [6, 6],
            [11, 9],
            [16, 6],
            [8, 14],
            [14, 16],
            [19, 12],
            [10, 20],
            [17, 20],
          ].map(([x, y], i) => (
            <Sparkle
              key={`hs${i}`}
              p={{ x: iso(hall.x + x, hall.y + y).x, y: iso(hall.x + x, hall.y + y).y - 40 }}
              delay={i * 350}
            />
          ))}
          {HALL_ROWS.flatMap((row, r) =>
            [0, 1, 2, 3, 4].map((k) => {
              const q = iso(hall.x + HALL_X0 + 1.5 + k * 3 + (r % 2) * 1.2, hall.y + row);
              return (
                <FloatingCandle
                  key={`fc${r}-${k}`}
                  p={{ x: q.x, y: q.y - 62 }}
                  delay={(r * 5 + k) * 370}
                />
              );
            }),
          )}
        </>
      ) : null}
      {gc
        ? [0, 1, 2, 3].map((i) => (
            <Sparkle
              key={`sp${i}`}
              p={{ x: gc.x - 14 + i * 9, y: gc.y - 3 + (i % 2) * 4 }}
              delay={i * 400}
            />
          ))
        : null}
      {FLOWER_SPOTS.map(([x, y], i) => (
        <Butterfly
          key={`bf${i}`}
          p={iso(x, y)}
          color={BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length]}
          delay={i * 900}
        />
      ))}
      {[
        [-1.5, -1],
        [1.8, 0.4],
        [0, 1.8],
        [-2.4, 1.2],
        [2.6, -1.6],
      ].map(([dx, dy], i) => {
        const q = iso(SX0 - 9 + dx, SZ + 52 + dy);
        return <Firefly key={`ff${i}`} p={{ x: q.x, y: q.y - 14 }} delay={i * 520} />;
      })}
      {[0, 1, 2].map((i) => {
        const q = iso(SX0 - 2, SY0 - 22);
        return (
          <Sparkle
            key={`cr${i}`}
            p={{ x: q.x - 10 + i * 10, y: q.y - 40 - (i % 2) * 14 }}
            delay={i * 500}
          />
        );
      })}
      <Cat />
      <Owl y={MAP_H * 0.25} duration={16000} delay={4000} />
      <Owl y={MAP_H * 0.55} duration={20000} delay={14000} />
      <Cloud y={MAP_H * 0.1} duration={90000} delay={0} scale={1.4} />
      <Cloud y={MAP_H * 0.45} duration={120000} delay={30000} scale={1.8} />
      <Cloud y={MAP_H * 0.7} duration={100000} delay={60000} scale={1.2} />
    </>
  );
}

const styles = StyleSheet.create({
  wing: { width: 4, height: 5, borderRadius: 2, marginHorizontal: 0.3, opacity: 0.95 },
  firefly: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F4FF9A',
    shadowColor: '#F4FF9A',
    shadowOpacity: 0.9,
    shadowRadius: 4,
  },
  candleGlow: {
    position: 'absolute',
    top: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255,200,90,0.35)',
  },
  candleFlame: { width: 3, height: 5, borderRadius: 2, backgroundColor: '#FFC24A' },
  candleStick: { width: 3, height: 9, backgroundColor: '#F4EBD0', borderRadius: 1 },
  cloud: { position: 'absolute', left: 0, width: 480, height: 160 },
  puff: { position: 'absolute', borderRadius: 200, backgroundColor: '#0B1A10', opacity: 0.07 },
  steam: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E8F6E0',
  },
  sparkle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  lampGlowOuter: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFC867',
    opacity: 0.22,
  },
  lampGlowInner: {
    position: 'absolute',
    left: 9,
    top: 9,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFE2A0',
    opacity: 0.45,
  },
});
