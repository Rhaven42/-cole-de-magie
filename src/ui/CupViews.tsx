import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { HOUSE_IDS, HOUSES, type HouseId } from '../data/houses';
import { PLOTS } from '../data/layout';
import type { GameState } from '../engine';
import { t } from '../i18n';
import { useGame } from '../state/store';
import { Crest } from './Crest';
import { iso, roomOrigin } from './iso';
import { formatNumber, radius, space } from './theme';

/** Cérémonie de fin de saison : podium des 4 Maisons. */
export function CupCeremony() {
  const c = useGame((s) => s.cupCeremony);
  if (!c) return null;
  const close = () => useGame.getState().setCupCeremony(null);
  const ranking = [...HOUSE_IDS].sort((a, b) => c.points[b] - c.points[a]);
  const podium = [ranking[1], ranking[0], ranking[2]];
  const heights = [70, 100, 50];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { borderColor: HOUSES[c.house].color }]}>
          <Text style={styles.title}>🏆 Coupe des Maisons</Text>
          <Text style={styles.winner}>{t(`house.${c.house}`)} remporte la saison !</Text>
          <View style={styles.podium}>
            {podium.map((h, i) =>
              h ? (
                <View key={h} style={styles.step}>
                  <Crest house={h} size={i === 1 ? 56 : 42} />
                  <View
                    style={[styles.block, { height: heights[i], backgroundColor: HOUSES[h].color }]}
                  >
                    <Text style={styles.place}>{[2, 1, 3][i]}</Text>
                    <Text style={styles.pts}>{formatNumber(c.points[h])}</Text>
                  </View>
                </View>
              ) : null,
            )}
          </View>
          {ranking[3] ? (
            <Text style={styles.fourth}>
              4e : {t(`house.${ranking[3]}`)} ({formatNumber(c.points[ranking[3]])} pts)
            </Text>
          ) : null}
          <Text style={styles.reward}>Récompense : +{formatNumber(c.coins)} 💰 et +1 💎</Text>
          <Text style={styles.note}>Son blason flotte maintenant dans la Grande Salle.</Text>
          <Pressable
            style={[styles.btn, { backgroundColor: HOUSES[c.house].color }]}
            onPress={close}
          >
            <Text style={styles.btnText}>Bravo !</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

/** Blason de la dernière Maison gagnante, accroché au mur de la Grande Salle. */
export function CupBanner({ game }: { game: GameState }) {
  const h = game.cup.lastWinner as HouseId | null;
  if (!h || !PLOTS.hall || !game.stations.hall) return null;
  const o = roomOrigin(PLOTS.hall);
  const p = iso(o.x + 6.5, o.y + 0.2);
  return (
    <View
      pointerEvents="none"
      style={[styles.banner, { left: p.x - 18, top: p.y - 70, borderColor: HOUSES[h].color }]}
    >
      <Crest house={h} size={30} />
      <Text style={styles.bannerText}>🏆</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: 320,
    backgroundColor: '#F3E3BF',
    borderRadius: radius.lg,
    borderWidth: 4,
    alignItems: 'center',
    padding: space.md,
  },
  title: { fontWeight: '900', fontSize: 20, color: '#4A2E16' },
  winner: {
    fontWeight: '900',
    fontSize: 15,
    color: '#6B4A2A',
    marginVertical: 4,
    textAlign: 'center',
  },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginVertical: space.sm },
  step: { alignItems: 'center', width: 80 },
  block: {
    width: 76,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  place: { color: '#fff', fontWeight: '900', fontSize: 22 },
  pts: { color: '#fff', fontWeight: '800', fontSize: 11 },
  fourth: { color: '#6B4A2A', fontSize: 12 },
  reward: { fontWeight: '900', color: '#C77A10', marginTop: 6 },
  note: { color: '#6B4A2A', fontSize: 12, marginTop: 2 },
  btn: { marginTop: space.sm, borderRadius: radius.sm, paddingHorizontal: 24, paddingVertical: 8 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  banner: {
    position: 'absolute',
    width: 36,
    alignItems: 'center',
    backgroundColor: 'rgba(43,26,14,0.85)',
    borderWidth: 2,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    paddingVertical: 3,
  },
  bannerText: { fontSize: 10 },
});
