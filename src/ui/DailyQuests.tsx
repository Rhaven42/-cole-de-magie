import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  DAILY_QUESTS,
  dailyBonusReady,
  dailyPending,
  dailyProgress,
  type DailyQuest,
} from '../engine';
import { TUTORIAL_DONE } from '../engine/tutorial';
import { t } from '../i18n';
import { useGame } from '../state/store';
import { colors, formatNumber, radius, space, TOUCH } from './theme';

/** Texte d'une quête du jour. */
export function questText(q: DailyQuest): string {
  const n = formatNumber(q.target);
  switch (q.kind) {
    case 'courses':
      return `Faire réussir ${n} cours`;
    case 'graduates':
      return `Diplômer ${n} élèves`;
    case 'seatUpgrades':
      return `Améliorer ${n} postes de travail`;
    case 'levelUps':
      return `Monter ${n} fois le niveau d'une salle`;
    case 'coins':
      return `Gagner ${n} 💰`;
    case 'bubbles':
      return `Attraper ${n} bulles surprises`;
    case 'tree':
      return `Cueillir ${n} fois l'Arbre magique`;
    case 'houseGrads':
      return `Diplômer ${n} élèves de ${t(`house.${q.param}`)}`;
    case 'courseX':
      return `Réussir ${n} cours de ${t(`course.${q.param}`)}`;
  }
}

const ICON: Record<DailyQuest['kind'], string> = {
  courses: '📚',
  graduates: '🎓',
  seatUpgrades: '🪑',
  levelUps: '⬆️',
  coins: '💰',
  bubbles: '🫧',
  tree: '🌳',
  houseGrads: '🛡️',
  courseX: '📖',
};

/** Bouton « Quêtes du jour » sur la carte (sous l'objectif guidé). */
export function DailyQuestsButton() {
  const game = useGame((s) => s.game);
  useGame((s) => s.rev);
  const d = game.dailyQuests;
  if (!d || (game.tutorial ?? TUTORIAL_DONE) < TUTORIAL_DONE) return null;
  const done = d.quests.filter((q) => q.claimed).length;
  const pending = dailyPending(game);
  return (
    <Pressable
      style={[styles.btnWrap, pending > 0 && styles.btnReady]}
      onPress={() => useGame.getState().setQuestsOpen(true)}
      accessibilityRole="button"
      accessibilityLabel="Quêtes du jour"
    >
      <Text style={styles.btnText}>
        📅 Quêtes {done}/{d.quests.length}
        {d.bonusClaimed ? ' ✓' : ''}
      </Text>
      {pending > 0 ? (
        <View style={styles.dot}>
          <Text style={styles.dotText}>{pending}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Fenêtre des quêtes du jour. */
export function DailyQuestsModal() {
  const open = useGame((s) => s.questsOpen);
  const game = useGame((s) => s.game);
  useGame((s) => s.rev);
  const d = game.dailyQuests;
  if (!open || !d) return null;
  const close = () => useGame.getState().setQuestsOpen(false);
  const bonus = dailyBonusReady(game);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>📅 Quêtes du jour</Text>
          <Text style={styles.sub}>Trois nouvelles quêtes chaque jour, à minuit.</Text>
          {d.quests.map((q, i) => {
            const v = dailyProgress(game, q);
            const ready = !q.claimed && v >= q.target;
            return (
              <View key={i} style={[styles.quest, q.claimed && styles.claimed]}>
                <Text style={styles.qIcon}>{ICON[q.kind]}</Text>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.qText}>{questText(q)}</Text>
                  <View style={styles.row}>
                    <View style={styles.bar}>
                      <View style={[styles.fill, { width: `${(v / q.target) * 100}%` }]} />
                    </View>
                    <Text style={styles.count}>
                      {formatNumber(v)}/{formatNumber(q.target)}
                    </Text>
                  </View>
                  <Text style={styles.reward}>
                    {formatNumber(q.coins)} 💰 · {q.gems} 💎
                  </Text>
                </View>
                {q.claimed ? (
                  <Text style={styles.check}>✓</Text>
                ) : (
                  <Pressable
                    style={[styles.claim, !ready && { backgroundColor: colors.disabled }]}
                    disabled={!ready}
                    onPress={() => useGame.getState().claimDailyQuest(i)}
                  >
                    <Text style={styles.claimText}>Récupérer</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
          <Pressable
            style={[styles.bonus, !bonus && { backgroundColor: colors.disabled }]}
            disabled={!bonus}
            onPress={() => useGame.getState().claimDailyBonus()}
          >
            <Text style={styles.bonusText}>
              {d.bonusClaimed
                ? 'Coffre du jour récupéré ✓'
                : `🎁 Coffre des 3 quêtes : ${DAILY_QUESTS.bonusGems} 💎`}
            </Text>
          </Pressable>
          <Pressable style={styles.close} onPress={close}>
            <Text style={styles.closeText}>{t('room.close')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  btnWrap: {
    position: 'absolute',
    top: 56,
    left: 8,
    backgroundColor: 'rgba(43,26,14,0.88)',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: '#C9A25A',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  btnReady: { backgroundColor: '#5FAE3A', borderColor: '#FFD86B' },
  btnText: { color: '#FFF3D6', fontWeight: '900', fontSize: 12 },
  dot: {
    position: 'absolute',
    top: -7,
    right: -7,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#E5484D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { color: '#fff', fontWeight: '900', fontSize: 11 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: colors.parchment,
    borderRadius: radius.lg,
    borderWidth: 4,
    borderColor: colors.goldDark,
    padding: space.lg,
    gap: space.sm,
  },
  title: { fontSize: 22, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  sub: { textAlign: 'center', fontSize: 12, color: '#6B4A2A' },
  quest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.parchmentDark,
    borderRadius: radius.md,
    padding: 8,
  },
  claimed: { opacity: 0.55 },
  qIcon: { fontSize: 24 },
  qText: { fontWeight: '800', color: colors.ink, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bar: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.15)',
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.gold },
  count: { fontSize: 11, fontWeight: '800', color: colors.inkSoft },
  reward: { fontSize: 11, fontWeight: '700', color: '#8A5A2B' },
  check: { color: colors.good, fontWeight: '900', fontSize: 22, paddingHorizontal: 8 },
  claim: {
    backgroundColor: colors.good,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    minHeight: 36,
    justifyContent: 'center',
  },
  claimText: { color: colors.white, fontWeight: '900', fontSize: 12 },
  bonus: {
    minHeight: TOUCH,
    backgroundColor: '#C98A1A',
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  bonusText: { color: colors.white, fontWeight: '900', fontSize: 15 },
  close: { alignItems: 'center', minHeight: 40, justifyContent: 'center' },
  closeText: { color: colors.inkSoft, fontWeight: '700' },
});
