import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SPRITES, type SpriteName } from '../assets';
import { ANNEXES, WING_EFFECT_TEXT } from '../data/annexes';
import { annexCost, annexLevel, annexUnlocked, shopIncomePerMin, type GameState } from '../engine';
import { useGame, useTick } from '../state/store';
import { ANNEX_W, annexPoint } from './annexLayout';
import { iso } from './iso';
import { formatNumber, radius, space } from './theme';

/** Point (carte) où toucher une annexe : son bâtiment. */
export function annexHit(mx: number, my: number, game: GameState): string | null {
  for (const a of ANNEXES) {
    const g = annexPoint(a.id);
    if (!g || (annexLevel(game, a.id) === 0 && !annexUnlocked(game, a))) continue;
    const p = iso(g.x, g.y);
    if (Math.abs(mx - p.x) < ANNEX_W / 2 && my < p.y + 6 && my > p.y - ANNEX_W) return a.id;
  }
  return null;
}

/** Étiquettes des annexes sur la carte (nom et niveau, ou « Construire »). */
export function AnnexLabels({ game }: { game: GameState }) {
  return (
    <>
      {ANNEXES.map((a) => {
        const g = annexPoint(a.id);
        const lvl = annexLevel(game, a.id);
        if (!g || (lvl === 0 && !annexUnlocked(game, a))) return null;
        const p = iso(g.x, g.y);
        const cost = annexCost(game, a.id);
        return (
          <View
            key={a.id}
            pointerEvents="none"
            style={[styles.label, { left: p.x - 55, top: p.y + 2 }]}
          >
            <Text style={styles.labelName} numberOfLines={1}>
              {a.icon} {a.name}
            </Text>
            <Text style={styles.labelSub}>
              {lvl > 0
                ? `Niv. ${lvl}${a.kind === 'shop' ? ` · ${formatNumber(shopIncomePerMin(game, a))} 💰/min` : ''}`
                : `🔨 Construire · ${formatNumber(cost ?? 0)} 💰`}
            </Text>
          </View>
        );
      })}
    </>
  );
}

/** Fiche d'une annexe : effet, niveau, amélioration. */
export function AnnexSheet() {
  useTick();
  const id = useGame((s) => s.annexOpen);
  const game = useGame((s) => s.game);
  const store = useGame.getState();
  const a = ANNEXES.find((x) => x.id === id);
  if (!a) return null;
  const close = () => store.openAnnex(null);
  const lvl = annexLevel(game, a.id);
  const cost = annexCost(game, a.id);
  const can = cost !== null && game.coins >= cost;
  const effect = (l: number) =>
    a.kind === 'shop'
      ? `${formatNumber(shopIncomePerMin(game, a, l))} 💰/min (${String(a.perStudentMin).replace('.', ',')} par élève et par niveau)`
      : WING_EFFECT_TEXT[a.effect!]((a.perLevel ?? 0) * l) + ' pour toute l’école';
  const sp = SPRITES[a.sprite as SpriteName];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={styles.sheet}>
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            {a.icon} {a.name}
          </Text>
          <Pressable onPress={close} style={styles.close} accessibilityLabel="Fermer">
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>
        <View style={styles.body}>
          <View style={styles.art}>
            {sp ? <Image source={sp.src} style={styles.img} resizeMode="contain" /> : null}
          </View>
          <Text style={styles.kind}>{a.kind === 'shop' ? 'Boutique' : 'Aile de l’école'}</Text>
          <Text style={styles.desc}>{a.desc}</Text>
          <View style={styles.levelBar}>
            <View style={[styles.levelFill, { width: `${(lvl / a.maxLevel) * 100}%` }]} />
            <Text style={styles.levelText}>
              {lvl > 0 ? `Niveau ${lvl} / ${a.maxLevel}` : 'Pas encore construite'}
            </Text>
          </View>
          {lvl > 0 ? <Text style={styles.now}>Actuellement : {effect(lvl)}</Text> : null}
          {cost !== null ? (
            <Text style={styles.next}>
              {lvl > 0 ? 'Niveau suivant' : 'Une fois construite'} : {effect(lvl + 1)}
            </Text>
          ) : null}
          {!annexUnlocked(game, a) ? (
            <Text style={styles.locked}>
              🔒 Construis {a.unlockRooms} salles de cours pour la débloquer
            </Text>
          ) : cost === null ? (
            <Text style={styles.max}>★ Niveau maximum</Text>
          ) : (
            <Pressable
              onPress={can ? () => store.upgradeAnnex(a.id) : undefined}
              style={[styles.btn, !can && styles.btnOff]}
            >
              <Text style={styles.btnText}>{lvl > 0 ? 'Améliorer' : 'Construire'}</Text>
              <Text style={styles.btnCost}>💰 {formatNumber(cost)}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    width: 110,
    alignItems: 'center',
    backgroundColor: 'rgba(43,26,14,0.82)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C9A25A',
    paddingVertical: 1,
  },
  labelName: { color: '#FFF3D6', fontSize: 8, fontWeight: '900' },
  labelSub: { color: '#FFD86B', fontSize: 8, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    backgroundColor: '#E9D2A6',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 4,
    borderColor: '#8A5A2B',
    paddingBottom: space.xl,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8A5A2B',
    paddingVertical: space.sm,
    borderTopLeftRadius: radius.lg - 4,
    borderTopRightRadius: radius.lg - 4,
  },
  bannerText: { color: '#FFF3D6', fontWeight: '900', fontSize: 18 },
  close: {
    position: 'absolute',
    right: space.sm,
    backgroundColor: '#C0392B',
    borderRadius: 6,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  body: { alignItems: 'center', padding: space.md, gap: 6 },
  art: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
  img: { width: 130, height: 130 },
  kind: { color: '#8A5A2B', fontWeight: '900', fontSize: 12, textTransform: 'uppercase' },
  desc: { color: '#4A2E16', textAlign: 'center' },
  levelBar: {
    alignSelf: 'stretch',
    height: 18,
    borderRadius: 9,
    backgroundColor: '#D8BE8A',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  levelFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#E07B2E' },
  levelText: { textAlign: 'center', fontWeight: '900', fontSize: 11, color: '#4A2E16' },
  now: { color: '#3D7A22', fontWeight: '800', textAlign: 'center' },
  next: { color: '#6B4A2A', fontWeight: '700', textAlign: 'center', fontSize: 12 },
  locked: { color: '#8A5A2B', fontWeight: '800', textAlign: 'center' },
  max: { color: '#C77A10', fontWeight: '900' },
  btn: {
    minWidth: 180,
    backgroundColor: '#5FAE3A',
    borderRadius: radius.sm,
    borderBottomWidth: 3,
    borderColor: '#3D7A22',
    alignItems: 'center',
    paddingVertical: 8,
  },
  btnOff: { backgroundColor: '#9A9EA2', borderColor: '#73777B' },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  btnCost: { color: '#FFF3C4', fontWeight: '800' },
});
