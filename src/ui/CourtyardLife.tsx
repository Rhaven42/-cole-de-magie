/**
 * Vie dans la cour : quelques élèves en temps libre, assis autour du feu de camp,
 * sur les bancs de la cour, devant l'échiquier géant ou à bavarder près de la fontaine.
 * Purement visuel ; plus l'école a d'élèves, plus il y a de monde dehors.
 */
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { HOUSE_IDS } from '../data/houses';
import { PLOT, ZONE1_ROW } from '../data/layout';
import type { GameState, Student } from '../engine';
import { Chibi, type Pose } from './Chibi';
import { courtyard, iso } from './iso';

const SIZE = 40;

interface Slot {
  x: number;
  y: number;
  pose: Pose;
  back?: boolean;
  flip?: boolean;
}

function slots(): Slot[] {
  const SX1 = PLOT.margin + PLOT.cols * (PLOT.size + PLOT.gap) - PLOT.gap;
  const SY0 = PLOT.margin + PLOT.top;
  const SZ = SY0 + ZONE1_ROW * (PLOT.size + PLOT.gap);
  const SX0 = PLOT.margin;
  const SY1 = SY0 + PLOT.rows * (PLOT.size + PLOT.gap) - PLOT.gap;
  const y1 = SY1;
  const { pathX, schoolFrontY } = courtyard();
  const fire = { x: SX1 + 18, y: SY0 - 4 };
  const chess = { x: SX1 + 19, y: SZ + 48 };
  const fountain = { x: pathX + 11, y: schoolFrontY + 7 };
  return [
    // bancs de la cour
    { x: pathX - 14, y: schoolFrontY + 9.2, pose: 'sit' },
    { x: pathX + 14, y: schoolFrontY + 9.2, pose: 'sit', flip: true },
    // échiquier géant
    { x: chess.x - 2.4, y: chess.y - 0.4, pose: 'stand', flip: true },
    { x: chess.x + 2.4, y: chess.y + 0.6, pose: 'stand' },
    // bavardage près de la fontaine
    { x: fountain.x - 2.4, y: fountain.y + 1.4, pose: 'stand', flip: true },
    { x: fountain.x - 1.2, y: fountain.y + 2.4, pose: 'stand', back: true },
    // feu de camp
    { x: fire.x - 0.2, y: fire.y - 1.6, pose: 'sit' },
    { x: fire.x - 1.7, y: fire.y + 0.2, pose: 'sit', flip: true },
    { x: fire.x + 1.4, y: fire.y + 1.2, pose: 'sit', back: true },
    // zone 1 décorée : lecture sous le kiosque, mare, serre, relais des balais…
    { x: SX0 - 9.5, y: SZ + 31.5, pose: 'sit' },
    { x: SX0 - 6, y: SY1 + 8.6, pose: 'stand', flip: true },
    { x: SX0 - 6, y: SZ + 50.6, pose: 'sit' },
    { x: SX0 - 6.4, y: SZ + 15.8, pose: 'stand', back: true },
    { x: pathX + 20.5, y: y1 + 7.6, pose: 'stand', flip: true },
    { x: pathX + 21.6, y: y1 + 8.3, pose: 'stand', back: true },
    { x: SX0 + 0.6, y: SY0 - 20.5, pose: 'stand' },
    { x: SX0 - 11.6, y: SY0 - 12.6, pose: 'sit', back: true },
    { x: SX0 - 12.6, y: SY1 + 9.5, pose: 'stand' },
    { x: SX0 - 8, y: SZ + 31.8, pose: 'sit', flip: true },
  ];
}

function Idle({ slot, student, delay }: { slot: Slot; student: Student; delay: number }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  const p = iso(slot.x, slot.y);
  const lift = v.interpolate({
    inputRange: [0, 1],
    outputRange: [0, slot.pose === 'sit' ? -0.6 : -1.5],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          left: p.x - SIZE / 2,
          top: p.y - SIZE,
          transform: [{ translateY: lift }, { scaleX: slot.flip ? -1 : 1 }],
        },
      ]}
    >
      <Chibi student={student} size={SIZE} back={slot.back} pose={slot.pose} />
    </Animated.View>
  );
}

export function CourtyardLife({ game }: { game: GameState }) {
  const count = Object.keys(game.students).length;
  const all = slots();
  const n = Math.min(all.length, Math.floor(count / 3));
  return (
    <>
      {all.slice(0, n).map((slot, i) => {
        const fake = { id: 9000 + i, house: HOUSE_IDS[i % 4] } as Student;
        return <Idle key={i} slot={slot} student={fake} delay={i * 230} />;
      })}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', width: SIZE, height: SIZE },
});
