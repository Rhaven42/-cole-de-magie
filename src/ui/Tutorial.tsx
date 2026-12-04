import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SPRITES } from '../assets';
import { COURSES } from '../data/courses';
import { TUTORIAL_DONE, tutorialStepDone } from '../engine';
import { PLOTS } from '../data/layout';
import { useGame } from '../state/store';
import { MAP_VIEW } from './DecorEditor';
import { gatePoint, iso, roomOrigin, roomSize } from './iso';
import { formatNumber, radius } from './theme';

interface Step {
  text: string;
  /** Lieu de la carte à montrer. */
  focus?: () => { x: number; y: number } | null;
  /** Étape validée par une action du joueur (sinon bouton « Suivant »). */
  auto?: boolean;
}

function room(id: string) {
  return () => {
    const def = PLOTS[id];
    if (!def) return null;
    const o = roomOrigin(def);
    const { w, h } = roomSize(id);
    return iso(o.x + w / 2, o.y + h / 2);
  };
}

const STEPS: Step[] = [
  {
    text: 'Bienvenue, directeur·rice ! Les futur·es élèves arrivent par la grande porte de la cour.',
    focus: () => {
      const g = gatePoint();
      return iso(g.x, g.y);
    },
  },
  {
    text: 'Ils passent au guichet de l’Accueil, puis le Chaporacle 🎩 les répartit dans une Maison.',
    focus: room('reception'),
  },
  {
    text: 'Ensuite, ils suivent les cours. Quand une bulle 💰 apparaît au-dessus d’une salle, touche-la pour récolter !',
    focus: room('course-potions'),
    auto: true,
  },
  {
    text: 'Touche la salle de Potions puis « Améliorer » : chaque niveau rapporte plus de pièces.',
    focus: room('course-potions'),
    auto: true,
  },
  {
    text: `Construis une nouvelle matière sur un panneau 🔨 (Botanique : ${formatNumber(COURSES.botany.price)} 💰). Chaque matière rapporte plus que la précédente.`,
    focus: room('course-botany'),
    auto: true,
  },
  {
    text: 'Bravo ! Les objectifs 📜 en haut te guident pour la suite. Tes diplômé·es deviendront de grands mages… et des bonus pour toujours.',
  },
];

/** Tutoriel de début de partie : quelques bulles guidées. */
export function Tutorial() {
  const game = useGame((s) => s.game);
  useGame((s) => s.rev);
  const step = game.tutorial ?? TUTORIAL_DONE;
  const def = STEPS[step];
  const done = def ? tutorialStepDone(game, step) : false;

  useEffect(() => {
    // Petit délai : la carte doit être prête avant de la déplacer.
    const id = setTimeout(() => {
      const p = STEPS[step]?.focus?.();
      if (p) MAP_VIEW.focus(p.x, p.y + 70);
    }, 400);
    return () => clearTimeout(id);
  }, [step]);

  useEffect(() => {
    if (def?.auto && done) useGame.getState().setTutorial(step + 1);
  }, [def, done, step]);

  if (!def) return null;
  const last = step === STEPS.length - 1;
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.card}>
        <Image source={SPRITES.mentor.src} style={styles.mentor} resizeMode="contain" />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.name}>Maître Orvald</Text>
          <Text style={styles.text}>{def.text}</Text>
          <View style={styles.row}>
            <Text style={styles.count}>
              {step + 1}/{STEPS.length}
            </Text>
            <View style={{ flex: 1 }} />
            {!last ? (
              <Pressable onPress={() => useGame.getState().setTutorial(TUTORIAL_DONE)}>
                <Text style={styles.skip}>Passer</Text>
              </Pressable>
            ) : null}
            {def.focus ? (
              <Pressable
                style={styles.btnGhost}
                onPress={() => {
                  const p = def.focus?.();
                  if (p) MAP_VIEW.focus(p.x, p.y + 70);
                }}
              >
                <Text style={styles.btnGhostText}>👁 Voir</Text>
              </Pressable>
            ) : null}
            {!def.auto ? (
              <Pressable
                style={styles.btn}
                onPress={() => useGame.getState().setTutorial(last ? TUTORIAL_DONE : step + 1)}
              >
                <Text style={styles.btnText}>{last ? 'Terminer' : 'Suivant'}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 10, right: 10, bottom: 150, alignItems: 'center' },
  card: {
    maxWidth: 460,
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(36,22,58,0.95)',
    borderWidth: 2,
    borderColor: '#FFC93C',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  // Le mentor dépasse du haut de la bulle, comme dans un dialogue.
  mentor: { width: 76, height: 96, marginTop: -40, marginLeft: -6 },
  name: { color: '#FFC93C', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  text: { color: '#FFF6E0', fontSize: 14, fontWeight: '700', lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  count: { color: '#BFAEDD', fontSize: 11, fontWeight: '800' },
  skip: { color: '#BFAEDD', fontSize: 12, textDecorationLine: 'underline' },
  btn: { backgroundColor: '#FFC93C', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  btnText: { color: '#3A2400', fontWeight: '900', fontSize: 13 },
  btnGhost: {
    borderColor: '#FFC93C',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  btnGhostText: { color: '#FFC93C', fontWeight: '800', fontSize: 12 },
});
