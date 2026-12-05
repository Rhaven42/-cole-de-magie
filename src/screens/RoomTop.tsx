import { useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SPRITES, type SpriteName } from '../assets';
import { PORTRAITS } from '../assets/portraits';
import { COURSES } from '../data/courses';
import { ECONOMY } from '../data/economy';
import { NAMED_PROFESSORS, professorLabel } from '../data/professors';
import { COURSE_PROPS } from '../data/roomProps';
import { SERVICES } from '../data/stations';
import {
  addSeatCost,
  courseReward,
  levelUpCost,
  levelForNextSeat,
  maxSeats,
  profLevel,
  propCost,
  slowestSeat,
  speedUpgradeCost,
  serviceTime,
  type GameState,
  type Station,
} from '../engine';
import { useGame } from '../state/store';
import { stationName, useHoldRepeat } from '../ui/kit';
import { formatDuration, formatNumber, formatSeconds, radius, space } from '../ui/theme';

/** Sprite représentatif d'une salle (son poste de travail). */
const ROOM_ICON: Record<string, string> = {
  potions: 'cauldron',
  botany: 'plant',
  history: 'desk',
  charms: 'stage',
  astronomy: 'telescope',
  flying: 'broom',
  divination: 'crystal',
  transfiguration: 'podium',
  defense: 'dummy',
  duel: 'duelCircle',
  runes: 'runeTable',
  creatures: 'nest',
  music: 'musicStand',
  starAlchemy: 'starAlembic',
  illusions: 'magicMirror',
  crystals: 'crystalPedestal',
  carnivorous: 'snapPot',
  weather: 'stormOrb',
  pyromancy: 'brazier',
  reception: 'counter',
  sorting: 'hat',
  hall: 'table',
  dorm: 'bed',
  exam: 'desk',
};

/** Bouton vert « Améliorer » avec son prix (gris si trop cher, « Max » si plafonné). */
export function UpgradeButton({
  cost,
  coins,
  onPress,
  label = 'Améliorer',
  blocked,
}: {
  cost: number | null;
  coins: number;
  onPress: () => void;
  label?: string;
  /** Texte affiché quand l'achat n'est pas encore possible (ex. « Niv. 4 requis »). */
  blocked?: string;
}) {
  const ok = cost !== null && coins >= cost;
  // Anti double appui : un achat à la fois, même en tapotant très vite.
  const last = useRef(0);
  const press = () => {
    const now = Date.now();
    if (now - last.current < 180) return;
    last.current = now;
    onPress();
  };
  // Doigt maintenu : l'amélioration se répète (de plus en plus vite) jusqu'au relâchement.
  const hold = useHoldRepeat(onPress, ok);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={ok ? press : undefined}
      onLongPress={hold.onLongPress}
      onPressOut={hold.onPressOut}
      delayLongPress={hold.delayLongPress}
      style={({ pressed }) => [
        styles.btn,
        !ok && styles.btnOff,
        pressed && ok && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <Text style={[styles.btnLabel, blocked && cost === null ? { fontSize: 12 } : null]}>
        {cost === null ? (blocked ?? 'Maximum') : label}
      </Text>
      {cost !== null ? <Text style={styles.btnCost}>💰 {formatNumber(cost)}</Text> : null}
    </Pressable>
  );
}

/** Haut de la fiche : carte de niveau, panneaux places / chrono, emplacements d'objets, prof. */
export function RoomTop({ st, game }: { st: Station; game: GameState }) {
  const store = useGame.getState();
  const coins = game.coins;
  const isCourse = st.kind === 'course';
  const key = isCourse ? st.courseId! : st.kind;
  const icon = SPRITES[(ROOM_ICON[key] ?? 'chest') as SpriteName];
  const who = { house: null, mood: 100 };
  const reward = isCourse ? courseReward(st, who, game) : 0;
  const next = isCourse ? courseReward({ ...st, level: st.level + 1 }, who, game) : 0;
  // Durée moyenne des places : chaque appui sur le chrono la fait baisser.
  const duration = st.seats.length
    ? st.seats.reduce((a, _, i) => a + serviceTime(st, i, undefined, game), 0) / st.seats.length
    : serviceTime(st, 0, undefined, game);
  const target = st.seats.length ? slowestSeat(st) : -1;
  // Effet exact du prochain appui sur le chrono : la place visée gagne un niveau.
  const gain = (() => {
    if (target < 0 || st.seats[target].level >= ECONOMY.seatUpgrade.maxLevel) return null;
    const now = serviceTime(st, target, undefined, game);
    const seats = st.seats.map((x, i) => (i === target ? { ...x, level: x.level + 1 } : x));
    return { now, next: serviceTime({ ...st, seats }, target, undefined, game) };
  })();
  const max = maxSeats(st);
  const capAll = isCourse ? ECONOMY.courseMaxSeats : max;
  const nextSeatLevel = st.seats.length >= max ? levelForNextSeat(st) : null;
  // Chrono : améliore la place la plus lente (la moins améliorée).
  const prof = isCourse ? NAMED_PROFESSORS[st.courseId!] : undefined;
  const props = isCourse ? (COURSE_PROPS[st.courseId!] ?? []) : [];
  const propBonus = props
    .filter((p) => (st.props ?? []).includes(p.id))
    .reduce((a, p) => a + (p.coinBonus ?? 0), 0);
  const desc = isCourse
    ? `${COURSES[st.courseId!].icon} ${formatDuration(COURSES[st.courseId!].duration)} de cours · ${COURSES[st.courseId!].xp} XP`
    : `${SERVICES[st.kind as Exclude<Station['kind'], 'course'>].icon} ${st.seats.length} ${st.seats.length > 1 ? 'places' : 'place'}`;

  return (
    <View>
      {/* Carte principale : niveau et gains */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconBox}>
            {icon ? <Image source={icon.src} style={styles.icon} resizeMode="contain" /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{stationName(st)}</Text>
            {isCourse ? (
              <Text style={styles.fee}>
                Gain par élève : <Text style={styles.feeValue}>💰 {formatNumber(reward)}</Text>
              </Text>
            ) : null}
            <Text style={styles.desc}>{desc}</Text>
          </View>
        </View>
        <View style={styles.dashed} />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            {isCourse && next > reward ? (
              <Text style={styles.nextText}>
                Suivant : +{formatNumber(next - reward)} 💰 par élève
                {maxSeats({ ...st, level: st.level + 1 }) > max ? ' · +1 place max' : ''}
              </Text>
            ) : (
              <Text style={styles.nextText}>
                −{Math.round(ECONOMY.level.timePerLevel * 100)} % de durée par niveau
              </Text>
            )}
            <View style={styles.bar}>
              <View
                style={[styles.barFill, { width: `${(st.level / ECONOMY.maxLevel) * 100}%` }]}
              />
              <Text style={styles.barText}>NIV. {st.level}</Text>
            </View>
          </View>
          <UpgradeButton
            cost={levelUpCost(st)}
            coins={coins}
            onPress={() => store.levelUp(st.id)}
          />
        </View>
      </View>

      {/* Places et chrono */}
      <View style={styles.panels}>
        <View style={[styles.panel, { flex: 1 }]}>
          <Text style={styles.panelTitle}>
            Places {st.seats.length} / {max}
          </Text>
          <View style={styles.seatGrid}>
            {Array.from({ length: Math.min(capAll, 12) }, (_, i) => {
              const seat = st.seats[i];
              const locked = !seat && i >= max;
              return (
                <View
                  key={i}
                  style={[
                    styles.seat,
                    seat ? styles.seatOn : locked ? styles.seatLocked : styles.seatOff,
                    seat?.occupant !== null && seat ? styles.seatBusy : null,
                  ]}
                >
                  <Text style={{ fontSize: locked ? 8 : 10 }}>
                    {seat ? '👤' : locked ? '🔒' : '＋'}
                  </Text>
                </View>
              );
            })}
          </View>
          <UpgradeButton
            cost={addSeatCost(st)}
            coins={coins}
            onPress={() => store.addSeat(st.id)}
            label="+1 place"
            blocked={nextSeatLevel ? `Salle niv. ${nextSeatLevel} requise` : undefined}
          />
        </View>
        <View style={[styles.panel, { flex: 1 }]}>
          <View style={styles.clock}>
            <View style={styles.clockKnob} />
            <Text style={styles.clockText}>{formatSeconds(duration)}</Text>
            <Text style={styles.clockSub}>moyenne</Text>
          </View>
          {target >= 0 ? (
            <Text style={styles.clockTarget}>
              Place n°{target + 1} · niv. {st.seats[target].level}
            </Text>
          ) : null}
          {gain ? (
            <Text style={styles.clockGain}>
              {formatSeconds(gain.now)} → {formatSeconds(gain.next)}
            </Text>
          ) : null}
          <UpgradeButton
            cost={speedUpgradeCost(st)}
            coins={coins}
            onPress={() => store.upgradeSpeed(st.id)}
          />
        </View>
      </View>

      {/* Objets spéciaux de la salle : nom, effet, installé ou à débloquer */}
      {props.length ? (
        <View style={styles.propsBox}>
          <Text style={styles.propsTitle}>✨ Objets spéciaux de la salle</Text>
          {props.map((p) => {
            const owned = !p.cost || (st.props ?? []).includes(p.id);
            const cost = owned ? null : propCost(st, p.id);
            const sp = SPRITES[p.sprite as SpriteName];
            const effect = p.coinBonus
              ? `+${Math.round(p.coinBonus * 100)} % d’Éclats pour chaque cours de cette salle`
              : 'Décoration de la salle (offerte)';
            return (
              <View key={p.id} style={[styles.propCard, owned && styles.propOwned]}>
                <View style={styles.propArt}>
                  {sp ? (
                    <Image
                      source={sp.src}
                      style={[styles.propImg, !owned && { opacity: 0.45 }]}
                      resizeMode="contain"
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.propName}>{p.name}</Text>
                  <Text style={styles.propEffect}>{effect}</Text>
                  {owned && p.cost ? (
                    <Text style={styles.propDone}>
                      ✓ Installé dans la salle (visible sur la carte)
                    </Text>
                  ) : null}
                </View>
                {owned ? (
                  <View style={styles.propCheck}>
                    <Text style={styles.propCheckText}>✓</Text>
                  </View>
                ) : (
                  <UpgradeButton
                    cost={cost}
                    coins={coins}
                    label="Installer"
                    onPress={() => store.buyProp(st.id, p.id)}
                  />
                )}
              </View>
            );
          })}
          {propBonus > 0 ? (
            <Text style={styles.propTotal}>
              Bonus total des objets : +{Math.round(propBonus * 100)} % d’Éclats
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Le prof de la salle */}
      {prof ? (
        <Pressable style={styles.profCard} onPress={() => store.select('staff')}>
          {PORTRAITS[st.courseId!] ? (
            <Image source={PORTRAITS[st.courseId!]!} style={styles.prof} resizeMode="contain" />
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.profName}>{professorLabel(prof)}</Text>
            {prof.trait ? <Text style={styles.profTrait}>« {prof.trait} »</Text> : null}
            <Text style={styles.profLvl}>
              Niv. {profLevel(game, st.courseId!)} · Salle des profs ›
            </Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const PAPER = '#F3E3BF';
const BORDER = '#D8BE8A';
const styles = StyleSheet.create({
  card: {
    backgroundColor: PAPER,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: BORDER,
    padding: space.sm,
    marginBottom: space.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  iconBox: {
    width: 74,
    height: 74,
    borderRadius: radius.sm,
    backgroundColor: '#E6CFA0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 62, height: 62 },
  cardTitle: { fontWeight: '900', fontSize: 16, color: '#4A2E16' },
  fee: { color: '#6B4A2A', fontWeight: '700', marginTop: 2 },
  feeValue: { color: '#C77A10', fontWeight: '900' },
  desc: { color: '#7A6446', fontSize: 12, marginTop: 2 },
  dashed: {
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: BORDER,
    marginVertical: space.sm,
  },
  nextText: { color: '#6B4A2A', fontSize: 12, fontWeight: '700', marginBottom: 4 },
  bar: {
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E6CFA0',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#E07B2E' },
  barText: { marginLeft: 8, fontSize: 10, fontWeight: '900', color: '#4A2E16' },
  btn: {
    minWidth: 104,
    backgroundColor: '#5FAE3A',
    borderRadius: radius.sm,
    borderBottomWidth: 3,
    borderColor: '#3D7A22',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  btnOff: { backgroundColor: '#9A9EA2', borderColor: '#73777B' },
  btnLabel: { color: '#fff', fontWeight: '900', fontSize: 15 },
  btnCost: { color: '#FFF3C4', fontWeight: '800', fontSize: 12 },
  panels: { flexDirection: 'row', gap: space.sm, marginBottom: space.sm },
  panel: {
    backgroundColor: PAPER,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: BORDER,
    padding: space.sm,
    alignItems: 'center',
    gap: space.sm,
  },
  panelTitle: { fontWeight: '900', fontSize: 16, color: '#4A2E16' },
  seatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
    width: 104,
  },
  seat: {
    width: 22,
    height: 22,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  seatOn: { backgroundColor: '#F6E27A', borderColor: '#C9A23A' },
  seatBusy: { backgroundColor: '#FFD23F' },
  seatOff: { backgroundColor: '#F3E3BF', borderColor: '#C9A23A', borderStyle: 'dashed' },
  seatLocked: { backgroundColor: '#7A5A3A', borderColor: '#5A3E22' },
  propsBox: {
    backgroundColor: PAPER,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: BORDER,
    padding: space.sm,
    marginBottom: space.sm,
    gap: 6,
  },
  propsTitle: { fontWeight: '900', fontSize: 15, color: '#4A2E16' },
  propCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: '#FBF1DA',
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: BORDER,
    padding: 6,
  },
  propOwned: { borderColor: '#5FAE3A', backgroundColor: '#EEF6DF' },
  propArt: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    backgroundColor: '#E6CFA0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  propImg: { width: 48, height: 48 },
  propName: { fontWeight: '900', color: '#4A2E16' },
  propEffect: { fontSize: 11, color: '#6B4A2A' },
  propDone: { fontSize: 11, color: '#3D7A22', fontWeight: '800', marginTop: 2 },
  propCheck: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#5FAE3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  propCheckText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  propTotal: { fontSize: 12, color: '#3D7A22', fontWeight: '900', textAlign: 'center' },
  clock: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 6,
    borderColor: '#C9A25A',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF6E0',
  },
  clockKnob: {
    position: 'absolute',
    top: -12,
    width: 16,
    height: 10,
    borderRadius: 3,
    backgroundColor: '#C9A25A',
  },
  clockText: { fontWeight: '900', fontSize: 18, color: '#4A2E16' },
  clockSub: { fontSize: 9, color: '#7A6446', fontWeight: '700' },
  clockGain: { color: '#3D7A22', fontWeight: '900', fontSize: 11, textAlign: 'center' },
  clockTarget: { fontSize: 11, color: '#6B4A2A', fontWeight: '800', marginTop: -4 },
  slots: {
    flexDirection: 'row',
    gap: space.sm,
    backgroundColor: PAPER,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: BORDER,
    padding: space.sm,
    flexWrap: 'wrap',
  },
  slot: {
    width: 62,
    height: 62,
    borderRadius: radius.sm,
    backgroundColor: '#B98A5A',
    borderWidth: 2,
    borderColor: '#8A5A2B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotOwned: { backgroundColor: '#E6CFA0', borderColor: '#C9A25A' },
  slotCan: { borderColor: '#5FAE3A', borderWidth: 3 },
  slotImg: { width: 50, height: 50 },
  slotCost: {
    position: 'absolute',
    bottom: 2,
    fontSize: 9,
    fontWeight: '900',
    color: '#FFF3C4',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 3,
    borderRadius: 3,
  },
  slotHint: { fontSize: 11, color: '#7A6446', marginTop: 4, marginBottom: space.sm },
  profCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: '#3E4A6B',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: '#C9A25A',
    padding: space.sm,
    marginBottom: space.sm,
  },
  prof: { width: 46, height: 84 },
  profName: { color: '#FFF3D6', fontWeight: '900' },
  profTrait: { color: '#D9C7A0', fontStyle: 'italic', fontSize: 12 },
  profLvl: { color: '#FFD86B', fontWeight: '800', fontSize: 12, marginTop: 2 },
});
