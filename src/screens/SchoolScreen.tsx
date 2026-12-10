/* eslint-disable react-hooks/immutability -- les valeurs partagées Reanimated (zoom, position) sont faites pour être modifiées. */
import { COURSE_IDS } from '../data/courses';
import { ZONES } from '../data/zones';
import { AdOffer } from '../ui/AdOffer';
import { isMealBreak } from '../data/progression';
import { HALL_ROWS, HALL_X0, ISO, PLOT, PLOTS, ZONE_ROWS } from '../data/layout';
import { HOUSE_IDS } from '../data/houses';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated as RNAnimated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SPRITES } from '../assets';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { COURSES, type CourseId } from '../data/courses';
import { ENVIRONMENTS } from '../data/environments';
import { EVENTS } from '../data/events';
import { DORM_PURCHASE } from '../data/stations';
import {
  queuePatience,
  waitMood,
  courseAvailable,
  zoneUnlocked,
  canUnlockZone,
  annexLevel,
  annexUnlocked,
  courseCost,
  examCost,
  dormCount,
  estimatedWait,
  isClosed,
  isBuilding,
  buildSeconds,
  buildProgress,
  buildRemaining,
  finishBuildCost,
  seatTier,
  storageCap,
  type GameState,
  type Station,
} from '../engine';
import { useGame, useTick } from '../state/store';
import { FloatText } from '../ui/Floater';
import { Hat, ThinkingCrests } from '../ui/Hat';
import {
  courtyard,
  gatePoint,
  hitPlot,
  iso,
  plotOrigin,
  MAP_H,
  MAP_W,
  roomOrigin,
  queueSpotFor,
  roomSize,
  seatPos,
  SORTING_DAIS_TOP,
  SORTING_PEDESTAL_W,
  SORTING_STEP_LIFT,
  unIso,
  type Anchor,
  type Pt,
} from '../ui/iso';
import { MapArt, type RoomSnapshot } from '../ui/MapArt';
import { stationName } from '../ui/kit';
import { colors, formatDuration, formatNumber } from '../ui/theme';
import { Walker } from '../ui/Walker';
import { Ambient, Explosion } from '../ui/Ambient';
import { MagicTree, treeScreenPos } from '../ui/MagicTree';
import { Ghosts } from '../ui/Ghosts';
import { AnnexLabels, annexHit } from '../ui/AnnexViews';
import { CupBanner } from '../ui/CupViews';
import { CourtyardLife } from '../ui/CourtyardLife';
import { GraduateParade } from '../ui/GraduateParade';
import { ANNEXES } from '../data/annexes';
import { SurpriseBubble, surprisePoint } from '../ui/SurpriseBubble';
import { GoalBanner } from '../ui/GoalBanner';
import { DailyQuestsButton } from '../ui/DailyQuests';
import { Tutorial } from '../ui/Tutorial';
import {
  DecorEditorBar,
  editorDragEnd,
  editorDragMove,
  editorDragStart,
  EditorMarker,
  editorTap,
  MAP_VIEW,
} from '../ui/DecorEditor';
import { Professor } from '../ui/Professor';

const MIN_SCALE = 0.25;
const MAX_SCALE = 1.8;
const MAX_QUEUE_SHOWN = 20;
/** Diamètre de la bulle de récolte au-dessus des salles. */
const COFFER = 40;
/** Nombre max d'élèves dessinés (la simulation, elle, gère tout le monde). */
const MAX_AGENTS = 120;

interface Placed {
  id: number;
  anchor: Anchor;
  sleeping: boolean;
  /** Vu de dos (élève tourné vers le tableau en classe). */
  back: boolean;
  /** Miroir horizontal (regarder vers la gauche de l'écran). */
  flip?: boolean;
  /** Priorité d'affichage (places d'abord, puis tête de file). */
  prio: number;
  /** Assis à table (cantine). */
  sit?: boolean;
  /** Assis derrière la table : bas du corps caché. */
  clip?: boolean;
  /** Mécontentement d'un élève qui attend trop (émoji au-dessus de la tête). */
  mood?: string;
  /** Minuteur au-dessus de la tête (guichet, Chaporacle, cours, examen). */
  timer?: { progress: number; icon: string; left?: number };
}

/** Ancrage (grille absolue + salle) de chaque élève visible. */
type Shared = { value: number };
/** Glisser d'un objet en cours (éditeur de décor). */
const dragState = { on: false, dx: 0, dy: 0 };
/** Relie l'éditeur de décor à la vue de la carte (zoom, centre, blocage du glisser). */
function bindMapView(v: { scale: Shared; tx: Shared; ty: Shared }, W: number, H: number) {
  MAP_VIEW.center = () => ({
    x: (W / 2 - v.tx.value) / v.scale.value,
    y: (H / 2 - v.ty.value) / v.scale.value,
  });
  MAP_VIEW.focus = (mx, my) => {
    v.tx.value = withTiming(W / 2 - mx * v.scale.value, { duration: 400 });
    v.ty.value = withTiming(H / 2 - my * v.scale.value, { duration: 400 });
  };
}

function placeStudents(game: GameState): Placed[] {
  const out: Placed[] = [];
  const meal = isMealBreak(game.time);
  const hall = game.stations.hall;
  const hallO = PLOTS.hall ? roomOrigin(PLOTS.hall) : null;
  // Cantine : chacun à la table de sa Maison, assis face à la table (des deux côtés).
  const perHouse: Record<number, number> = {};
  const atTable = (id: number, prio: number) => {
    if (!hallO || !hall) return;
    const s = game.students[id];
    const hi = Math.max(0, HOUSE_IDS.indexOf(s?.house ?? 'pyrraxe'));
    const k = (perHouse[hi] = (perHouse[hi] ?? -1) + 1);
    if (k >= 20) return; // table pleine (10 places de chaque côté)
    const side = k % 2 === 0 ? -1 : 1;
    out.push({
      id,
      anchor: {
        g: {
          x: hallO.x + HALL_X0 + 0.8 + Math.floor(k / 2) * 1.45,
          y: hallO.y + HALL_ROWS[hi] + side * 1.15,
        },
        room: hall.id,
      },
      sleeping: false,
      back: side > 0,
      sit: true,
      clip: side < 0,
      prio,
    });
  };
  if (hall) for (const seat of hall.seats) if (seat.occupant !== null) atTable(seat.occupant, 0);
  for (const st of Object.values(game.stations)) {
    const def = PLOTS[st.id];
    if (!def || st.kind === 'hall') continue;
    // Grand repas : toute la classe (et sa file) part manger.
    if (meal && st.kind === 'course') {
      for (const seat of st.seats) if (seat.occupant !== null) atTable(seat.occupant, 0);
      for (const id of st.queue) atTable(id, 1);
      continue;
    }
    const o = roomOrigin(def);
    st.seats.forEach((seat, i) => {
      if (seat.occupant === null) return;
      const sp = seatPos(st.kind, i, seat.pos);
      const course = st.kind === 'course' || st.kind === 'exam';
      const atDesk = st.kind === 'reception';
      const dx = st.kind === 'dorm' ? -0.2 : course ? 0.6 : atDesk ? 0 : 0.35;
      const dy = course ? 0.15 : atDesk ? 0.2 : 0.1;
      // Au Chaporacle, l'élève est assis sur la marche de l'estrade (un peu plus haut).
      const up = st.kind === 'sorting' ? SORTING_STEP_LIFT / ISO.tileH : 0;
      out.push({
        id: seat.occupant,
        anchor: { g: { x: o.x + sp.x + dx - up, y: o.y + sp.y + dy - up }, room: st.id },
        sleeping: st.kind === 'dorm',
        // Devant son poste, tourné vers lui et vers le professeur (en haut à gauche).
        // Au guichet : de dos, face au comptoir et au personnel.
        back: course || atDesk,
        flip: course,
        prio: 0,
        timer: timerFor(st, seat),
      });
    });
    const patience = queuePatience(game, st);
    st.queue.slice(0, MAX_QUEUE_SHOWN).forEach((id, k) => {
      const q = queueSpotFor(st.id, k);
      const s = game.students[id];
      const waited = s?.activity.mode === 'queue' ? game.time - s.activity.since : 0;
      out.push({
        id,
        anchor: { g: { x: o.x + q.x, y: o.y + q.y }, room: def.hostedIn ? st.id : null },
        sleeping: false,
        back: false,
        prio: 1 + k,
        mood: patience ? (waitMood(waited / patience) ?? undefined) : undefined,
      });
    });
  }
  return out.sort((a, b) => a.prio - b.prio).slice(0, MAX_AGENTS);
}

/** Icône du minuteur selon le lieu (et la matière). */
function timerFor(st: Station, seat: Station['seats'][number]) {
  if (seat.total <= 0) return undefined;
  const icon =
    st.kind === 'course' && st.courseId
      ? COURSES[st.courseId].icon
      : st.kind === 'reception'
        ? '📜'
        : st.kind === 'sorting'
          ? '🎩'
          : st.kind === 'exam'
            ? '🎓'
            : null;
  if (!icon) return undefined;
  return { progress: 1 - seat.remaining / seat.total, icon, left: Math.max(0, seat.remaining) };
}

function seatsOf(st: Station): Pt[] {
  return st.seats.map((seat, i) => seatPos(st.kind, i, seat.pos));
}

function snapshot(game: GameState) {
  const rooms: RoomSnapshot[] = game.stationOrder.map((id) => {
    const s = game.stations[id];
    return {
      id,
      kind: s.kind,
      courseId: s.courseId,
      level: s.level,
      seats: seatsOf(s),
      seatTiers: s.seats.map((x) => seatTier(x.level)),
      props: s.props ?? [],
      ...(isBuilding(game, s) ? { building: true } : {}),
    };
  });
  const plots: { id: string; available: boolean }[] = [];
  for (const cid of Object.keys(COURSES) as CourseId[]) {
    const id = `course-${cid}`;
    // Les salles des zones encore fermées restent sous le brouillard.
    if (!game.stations[id] && courseAvailable(game, cid)) plots.push({ id, available: true });
  }
  if (!game.stations.exam) plots.push({ id: 'exam', available: true });
  // Tous les dortoirs à venir sont tracés ; seul le prochain est constructible.
  const nextDorm = dormCount(game);
  for (let d = nextDorm; d < DORM_PURCHASE.max; d++)
    plots.push({ id: `dorm-${d}`, available: d === nextDorm });
  const annexes = ANNEXES.map((a) => ({
    id: a.id,
    level: annexLevel(game, a.id),
    unlocked: annexUnlocked(game, a),
  }));
  const zones = ZONES.map((z) => z.id).filter((z) => zoneUnlocked(game, z));
  return { rooms, plots, env: game.meta.env, annexes, zones };
}

function roomCenter(id: string): Pt {
  const def = PLOTS[id];
  const o = roomOrigin(def);
  const { w, h } = roomSize(id);
  return iso(o.x + w / 2, o.y + h / 2);
}

/** Position de la bulle de récolte (écran carte) : au-dessus du milieu de la salle. */
function cofferPos(id: string): Pt {
  const c = roomCenter(id);
  return { x: c.x, y: c.y - 6 };
}

function RoomLabel({ st, managed, meal }: { st: Station; managed: boolean; meal: boolean }) {
  const def = PLOTS[st.id];
  const o = roomOrigin(def);
  // Panneau posé devant le coin avant de la salle (dans le couloir).
  const { w: rw, h: rh } = roomSize(st.id);
  const front = iso(o.x + rw - PLOT.size * 0.2, o.y + rh - PLOT.size * 0.2);
  const crowded = st.queue.length > st.seats.length * 1.5;
  return (
    <View pointerEvents="none" style={[styles.label, { left: front.x - 70, top: front.y - 18 }]}>
      <Text style={styles.labelName} numberOfLines={1}>
        {managed ? '👔 ' : ''}
        {stationName(st)} <Text style={styles.labelLvl}>· {st.level}</Text>
      </Text>
      <Text style={styles.labelSub}>
        {meal && st.kind === 'course'
          ? `🍽️ Pause repas · 👥 ${st.queue.length}`
          : `👥 ${st.queue.length} · ⏳ ${formatDuration(estimatedWait(st))}`}
      </Text>
      {crowded ? <View style={styles.badge} /> : null}
    </View>
  );
}

/** Bulle de pièces qui saute au-dessus de la salle : la toucher récolte le coffre. */
function Coffer({ st }: { st: Station }) {
  const p = cofferPos(st.id);
  const full = st.pending >= storageCap(st);
  const [bounce] = useState(() => new RNAnimated.Value(0));
  const [pop] = useState(() => new RNAnimated.Value(0));
  useEffect(() => {
    RNAnimated.spring(pop, {
      toValue: 1,
      friction: 4,
      tension: 120,
      useNativeDriver: true,
    }).start();
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(bounce, { toValue: 1, duration: 450, useNativeDriver: true }),
        RNAnimated.timing(bounce, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bounce, pop]);
  return (
    <RNAnimated.View
      pointerEvents="none"
      style={[
        styles.coffer,
        {
          left: p.x - COFFER / 2,
          top: p.y - COFFER,
          transform: [
            { translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
            { scale: pop },
          ],
        },
      ]}
    >
      <View style={[styles.cofferBubble, full && styles.cofferFull]}>
        <Text style={styles.cofferIcon}>💰</Text>
      </View>
      <View style={styles.cofferTail} />
      <View style={[styles.cofferPill, full && styles.cofferPillFull]}>
        <Text style={styles.cofferText}>{full ? 'PLEIN' : formatNumber(st.pending)}</Text>
      </View>
    </RNAnimated.View>
  );
}

function BuildSign({ id, game }: { id: string; game: GameState }) {
  const p = roomCenter(id);
  const isCourse = id.startsWith('course-');
  const cid = id.slice(7) as CourseId;
  const cost = isCourse ? courseCost(game, cid) : id === 'exam' ? examCost(game) : null;
  const isExam = id === 'exam';
  const text = isCourse
    ? `${COURSES[cid].icon} ${stationName({ kind: 'course', courseId: cid } as Station)}`
    : isExam
      ? '📝 Salle des Examens'
      : '🛏️ Dortoir';
  const affordable = cost !== null && game.coins >= cost;
  return (
    <View pointerEvents="none" style={[styles.sign, { left: p.x - 65, top: p.y - 26 }]}>
      <Text style={styles.signText} numberOfLines={1}>
        🔨 {text}
      </Text>
      <Text style={[styles.signPrice, affordable && { color: '#8BE08F' }]}>
        {cost !== null ? `${formatNumber(cost)} 💰` : 'Construire'}
        {cost !== null
          ? ` · 🏗️ ${formatDuration(
              buildSeconds(
                isCourse ? { kind: 'course', courseId: cid } : { kind: isExam ? 'exam' : 'dorm' },
              ),
            )}`
          : ''}
      </Text>
      {isCourse ? (
        <Text style={styles.signYear}>
          +{formatNumber(COURSES[cid].reward)} 💰 / cours · Année {COURSES[cid].yearMin}+
        </Text>
      ) : null}
    </View>
  );
}

/** Zone (d'après la rangée de parcelle) ouverte ? */
function plotZoneOpen(game: GameState, py: number): boolean {
  const z = Number(
    Object.entries(ZONE_ROWS).find(([, rows]) => (rows as number[]).includes(py))?.[0] ?? 1,
  );
  return zoneUnlocked(game, z);
}

/** Panneau au-dessus du brouillard d'une zone fermée. */
function ZoneSign({ zone, game }: { zone: number; game: GameState }) {
  const def = ZONES.find((z) => z.id === zone)!;
  const rows = ZONE_ROWS[zone];
  const o = plotOrigin(2, rows[0]);
  const p = iso(o.x + PLOT.size / 2, o.y + PLOT.size / 2);
  const ready = canUnlockZone(game, zone);
  return (
    <View pointerEvents="none" style={[styles.zoneSign, { left: p.x - 80, top: p.y - 60 }]}>
      <Text style={styles.zoneTitle}>
        {def.icon} Zone {zone}
      </Text>
      <Text style={styles.zoneName}>{def.name}</Text>
      <Text style={[styles.zoneLock, ready && { color: '#8BE08F' }]}>
        {ready ? '✨ Prête à ouvrir !' : '🔒 Touchez pour voir'}
      </Text>
    </View>
  );
}

const HAT_SIZE = 78;

/** Le Chaporacle sur son grand piédestal, au sommet de l'estrade du Salon des Destinées. */
function SortingHat({ game }: { game: GameState }) {
  const st = game.stations.sorting;
  const o = roomOrigin(PLOTS.sorting);
  const c = iso(o.x + PLOT.size / 2, o.y + PLOT.size / 2);
  const busy = st.seats.some((x) => x.occupant !== null);
  // Posé sur le coussin du piédestal, au sommet de l'estrade.
  const ped = SPRITES.hatPedestal;
  const cushion = c.y - SORTING_DAIS_TOP - (SORTING_PEDESTAL_W * ped.h) / ped.w + 16;
  const size = HAT_SIZE;
  const h = (size * SPRITES.hat.h) / SPRITES.hat.w;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: c.x - size / 2, top: cushion - h + 6 }}
    >
      <Hat size={size} talking={busy} />
      {busy ? (
        <View style={{ position: 'absolute', left: size - 8, top: -34 }}>
          <ThinkingCrests size={44} />
        </View>
      ) : null}
    </View>
  );
}

/** Chantier sur la carte : grue, temps restant et barre d'avancement (touchable via la salle). */
function BuildSite({ st, game }: { st: Station; game: GameState }) {
  const c = roomCenter(st.id);
  const left = buildRemaining(game, st);
  return (
    <View pointerEvents="none" style={[styles.site, { left: c.x - 80, top: c.y - 175 }]}>
      <View style={styles.sitePill}>
        <View style={styles.siteRow}>
          <Image source={SPRITES.iconHourglass.src} style={styles.siteIc} />
          <Text style={styles.siteText}>{formatDuration(Math.ceil(left))}</Text>
        </View>
        <View style={styles.siteBar}>
          <View
            style={[styles.siteFill, { width: `${Math.round(buildProgress(game, st) * 100)}%` }]}
          />
        </View>
        <View style={styles.siteRow}>
          <Image source={SPRITES.iconFinish.src} style={styles.siteIc} />
          <Text style={styles.siteGem}>{finishBuildCost(left)} 💎</Text>
        </View>
      </View>
      <Image source={SPRITES.constructionSite.src} style={styles.siteImg} resizeMode="contain" />
    </View>
  );
}

/** Marqueurs visuels des événements en cours (fumée, fantôme, étoiles, banquet). */
function EventMarkers({ game }: { game: GameState }) {
  const marks: { key: string; id: string; icon: string; big?: boolean }[] = [];
  for (const st of Object.values(game.stations)) {
    if (isClosed(game, st) && !isBuilding(game, st))
      marks.push({ key: `x-${st.id}`, id: st.id, icon: '💨💥💨', big: true });
  }
  for (const e of game.events) {
    if (e.until <= game.time) continue;
    if (e.id === 'ghost' && e.stationId)
      marks.push({ key: `g-${e.stationId}`, id: e.stationId, icon: EVENTS.ghost.icon, big: true });
    if (e.id === 'banquet') marks.push({ key: 'banquet', id: 'hall', icon: '🍗🎉🥧', big: true });
    if (e.id === 'shootingStars') {
      for (const id of ['course-astronomy', 'course-divination'])
        if (game.stations[id]) marks.push({ key: `s-${id}`, id, icon: '🌠✨🌠', big: true });
    }
  }
  return (
    <>
      {marks.map((m) => {
        const c = roomCenter(m.id);
        if (m.key.startsWith('x-')) return <Explosion key={m.key} p={c} />;
        if (m.key.startsWith('g-')) {
          return (
            <Image
              key={m.key}
              source={SPRITES.ghost.src}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: c.x - 28,
                top: c.y - 96,
                width: 56,
                height: (56 * SPRITES.ghost.h) / SPRITES.ghost.w,
                opacity: 0.85,
              }}
            />
          );
        }
        return (
          <Text
            key={m.key}
            pointerEvents="none"
            style={[styles.mark, { left: c.x - 60, top: c.y - 70 }, m.big && { fontSize: 30 }]}
          >
            {m.icon}
          </Text>
        );
      })}
    </>
  );
}

/** École en vue isométrique : glisser pour se déplacer, pincer pour zoomer, toucher une salle ou un élève. */
export function SchoolScreen() {
  useTick();
  const game = useGame((s) => s.game);
  const floaters = useGame((s) => s.floaters);
  const [size, setSize] = useState({ w: 390, h: 700 });

  // Cadrage initial : Accueil, Salon, Grande Salle et Potions visibles.
  // Cadrage initial : la cour d'entrée, l'Accueil et le Salon des Destinées.
  const cy = courtyard();
  const start = iso((cy.pathX + cy.gateX) / 2 - 3, (cy.schoolFrontY + cy.gateY) / 2 - 6);
  const scale = useSharedValue(0.5);
  const tx = useSharedValue(195 - start.x * 0.5);
  const ty = useSharedValue(380 - start.y * 0.5);

  const W = size.w;
  const H = size.h;
  // L'éditeur de décor lit le zoom et le centre de l'écran, et bloque le glisser de la carte.
  useEffect(() => bindMapView({ scale, tx, ty }, W, H));
  const clampT = (s: number) => {
    'worklet';
    tx.value = Math.min(W * 0.25, Math.max(W * 0.75 - MAP_W * s, tx.value));
    ty.value = Math.min(H * 0.25, Math.max(H * 0.75 - MAP_H * s, ty.value));
  };

  const placed = placeStudents(game);

  const onTap = (sx: number, sy: number) => {
    const store = useGame.getState();
    const g = store.game;
    const mx = (sx - tx.value) / scale.value;
    const my = (sy - ty.value) / scale.value;
    // Éditeur de décor (administration) : les touchers servent à l'édition.
    if (store.editor.on) {
      editorTap(mx, my);
      return;
    }
    // 0. Événement surprise en classe : la bulle passe avant tout.
    if (g.surprise && g.surprise.until > g.time) {
      const sp = surprisePoint(g.surprise.stationId);
      if (sp && Math.abs(mx - sp.x) < 70 && Math.abs(my - sp.y) < 45) {
        store.catchSurprise();
        return;
      }
    }
    // 0. Annexes (boutiques, ailes)
    const annex = annexHit(mx, my, g);
    if (annex) {
      store.openAnnex(annex);
      return;
    }
    // 0. Arbre enchanté de la cour
    const tp = treeScreenPos();
    if (Math.abs(mx - tp.x) < 50 && my < tp.y + 8 && my > tp.y - 150) {
      store.openPanel('tree');
      return;
    }
    // 1. Coffres
    for (const st of Object.values(g.stations)) {
      if (st.kind !== 'course' || st.pending < 1) continue;
      const p = cofferPos(st.id);
      if (Math.abs(mx - p.x) < COFFER * 0.8 && my > p.y - COFFER - 12 && my < p.y + 16) {
        store.collect(st.id);
        return;
      }
    }
    // 2. Élèves (position cible)
    let best: { id: number; d: number } | null = null;
    for (const p of placeStudents(g)) {
      const s = iso(p.anchor.g.x, p.anchor.g.y);
      const d = Math.hypot(mx - s.x, my - (s.y - 10));
      if (d < 16 && (!best || d < best.d)) best = { id: p.id, d };
    }
    if (best) {
      store.selectStudent(best.id);
      return;
    }
    // 3. Salles et parcelles
    const id = hitPlot(unIso(mx, my));
    if (!id) return;
    // Zone fermée ou Maison des Clubs : fenêtre des Zones.
    if (id === 'clubs' || (PLOTS[id] && !plotZoneOpen(g, PLOTS[id].py))) {
      store.openPanel('zones');
      return;
    }
    if (
      g.stations[id] ||
      id === 'staff' ||
      id.startsWith('course-') ||
      id === 'exam' ||
      id === `dorm-${dormCount(g)}`
    )
      store.select(id);
  };

  // Configurations de gestes stables : sinon chaque rendu (4×/s) recrée les gestes
  // et un toucher en cours peut être annulé.
  const tapRef = useRef(onTap);
  useEffect(() => {
    tapRef.current = onTap;
  });
  const editing = useGame((s) => s.editor.on);
  const panConfig = useMemo(
    () =>
      editing
        ? // Éditeur de décor : un glisser qui part de l'objet sélectionné le déplace,
          // sinon il fait défiler la carte (exécuté côté JS).
          {
            runOnJS: true,
            onBegin: (e: { x: number; y: number }) => {
              dragState.on = editorDragStart(
                (e.x - tx.value) / scale.value,
                (e.y - ty.value) / scale.value,
              );
              dragState.dx = 0;
              dragState.dy = 0;
            },
            onUpdate: (e: {
              changeX: number;
              changeY: number;
              translationX: number;
              translationY: number;
            }) => {
              if (dragState.on) {
                dragState.dx = e.translationX / scale.value;
                dragState.dy = e.translationY / scale.value;
                editorDragMove(dragState.dx, dragState.dy);
                return;
              }
              tx.value += e.changeX;
              ty.value += e.changeY;
              clampT(scale.value);
            },
            onFinalize: () => {
              if (dragState.on) editorDragEnd(dragState.dx, dragState.dy);
              dragState.on = false;
            },
          }
        : {
            onUpdate: (e: { changeX: number; changeY: number }) => {
              'worklet';
              tx.value += e.changeX;
              ty.value += e.changeY;
              clampT(scale.value);
            },
          },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, H, editing],
  );
  const pinchConfig = useMemo(
    () => ({
      onUpdate: (e: { scaleChange: number; focalX: number; focalY: number }) => {
        'worklet';
        const s0 = scale.value;
        const s1 = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s0 * e.scaleChange));
        tx.value = e.focalX - (e.focalX - tx.value) * (s1 / s0);
        ty.value = e.focalY - (e.focalY - ty.value) * (s1 / s0);
        scale.value = s1;
        clampT(s1);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, H],
  );
  const tapConfig = useMemo(
    () => ({
      runOnJS: true,
      maxDistance: 12,
      onActivate: (e: { x: number; y: number }) => tapRef.current(e.x, e.y),
    }),
    [],
  );
  const pan = usePanGesture(panConfig);
  const pinch = usePinchGesture(pinchConfig);
  const tap = useTapGesture(tapConfig);
  const gesture = useSimultaneousGestures(pan, pinch, tap);

  const zoom = (f: number) => {
    const s0 = scale.value;
    const s1 = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s0 * f));
    const cx = W / 2;
    const cy = H / 2;
    tx.value = withTiming(cx - (cx - tx.value) * (s1 / s0), { duration: 200 });
    ty.value = withTiming(cy - (cy - ty.value) * (s1 / s0), { duration: 200 });
    scale.value = withTiming(s1, { duration: 200 });
  };

  const mapStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  const decorRev = useGame((s) => s.decorRev);
  const snap = snapshot(game);
  const snapKey = JSON.stringify(snap);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableSnap = useMemo(() => snap, [snapKey]);
  const ordered = [...placed].sort(
    (a, b) => iso(a.anchor.g.x, a.anchor.g.y).y - iso(b.anchor.g.x, b.anchor.g.y).y,
  );
  const gate: Anchor = { g: gatePoint(), room: null };
  const env = ENVIRONMENTS[game.meta.env] ?? ENVIRONMENTS[0];

  return (
    <View
      style={[styles.viewport, { backgroundColor: env.backdrop }]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      <GestureDetector gesture={gesture}>
        {/* touchAction « none » : sur le web/mobile, le navigateur ne vole plus le glissé à un doigt. */}
        <View style={[StyleSheet.absoluteFill, styles.noTouchScroll]}>
          <Animated.View style={[styles.map, mapStyle]}>
            <MapArt
              env={stableSnap.env}
              rooms={stableSnap.rooms}
              plots={stableSnap.plots}
              rev={decorRev}
              annexes={stableSnap.annexes}
              zones={stableSnap.zones}
            />
            {ZONES.filter((z) => !stableSnap.zones.includes(z.id)).map((z) => (
              <ZoneSign key={`zs${z.id}`} zone={z.id} game={game} />
            ))}
            {stableSnap.plots
              .filter((p) => p.available)
              .map((p) => (
                <BuildSign key={p.id} id={p.id} game={game} />
              ))}
            {game.stationOrder
              .filter(
                (id) =>
                  game.stations[id].kind === 'course' &&
                  !!PLOTS[id] &&
                  !isBuilding(game, game.stations[id]),
              )
              .map((id) => {
                const st = game.stations[id];
                return (
                  <Professor
                    key={`prof-${id}`}
                    stationId={id}
                    courseId={st.courseId!}
                    seat={Math.max(0, COURSE_IDS.indexOf(st.courseId!))}
                    teaching={st.seats.some((x) => x.occupant !== null)}
                    eating={isMealBreak(game.time)}
                  />
                );
              })}
            {ordered.map((p) => {
              const s = game.students[p.id];
              if (!s) return null;
              const fresh = game.time - s.arrivedAt < 3;
              return (
                <Walker
                  key={p.id}
                  student={s}
                  anchor={p.anchor}
                  sleeping={p.sleeping}
                  back={p.back}
                  flip={p.flip}
                  sit={p.sit}
                  clip={p.clip}
                  timer={p.timer}
                  mood={p.mood}
                  favorite={game.favorite === s.id}
                  from={fresh ? gate : undefined}
                />
              );
            })}
            <Ambient game={game} />
            <MagicTree game={game} />
            <Ghosts />
            <SurpriseBubble game={game} />
            <AnnexLabels game={game} />
            <CupBanner game={game} />
            <CourtyardLife game={game} />
            <GraduateParade />
            <EditorMarker />
            <SortingHat game={game} />
            <EventMarkers game={game} />
            {game.stationOrder.map((id) =>
              isBuilding(game, game.stations[id]) ? (
                <BuildSite key={`b-${id}`} st={game.stations[id]} game={game} />
              ) : null,
            )}
            {game.stationOrder.map((id) =>
              isBuilding(game, game.stations[id]) ? null : (
                <RoomLabel
                  key={id}
                  st={game.stations[id]}
                  managed={!!game.managers[id]}
                  meal={isMealBreak(game.time)}
                />
              ),
            )}
            {game.stationOrder.map((id) => {
              const st = game.stations[id];
              return st.kind === 'course' && st.pending >= 1 ? (
                <Coffer key={`c-${id}`} st={st} />
              ) : null;
            })}
            {floaters.map((f) => {
              if (!PLOTS[f.stationId]) return null;
              const c = roomCenter(f.stationId);
              return (
                <View
                  key={f.key}
                  pointerEvents="none"
                  style={[styles.floatBox, { left: c.x - 60, top: c.y - 40 }]}
                >
                  <FloatText text={f.text} color={f.color} offset={(f.key % 7) / 7} />
                </View>
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
      <View style={styles.zoomCol}>
        <Pressable style={styles.zoomBtn} onPress={() => zoom(1.25)} accessibilityLabel="Zoomer">
          <Text style={styles.zoomText}>＋</Text>
        </Pressable>
        <Pressable style={styles.zoomBtn} onPress={() => zoom(0.8)} accessibilityLabel="Dézoomer">
          <Text style={styles.zoomText}>－</Text>
        </Pressable>
      </View>
      <Pressable
        style={styles.collectAll}
        onPress={() => useGame.getState().collectAll()}
        accessibilityLabel="Tout récolter"
      >
        <Text style={styles.collectText}>💰 Tout récolter</Text>
      </Pressable>
      {editing ? null : <AdOffer />}
      {editing ? null : <GoalBanner />}
      {editing ? null : <DailyQuestsButton />}
      {editing ? null : <Tutorial />}
      <DecorEditorBar />
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden' },
  // Propriété web (react-native-web) : désactive le défilement natif au doigt.
  noTouchScroll: { touchAction: 'none' } as object,
  site: { position: 'absolute', width: 160, alignItems: 'center' },
  siteImg: { width: 150, height: 150 },
  siteRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  siteIc: { width: 16, height: 16 },
  sitePill: {
    marginBottom: -6,
    zIndex: 1,
    backgroundColor: 'rgba(43,26,14,0.92)',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E0A526',
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    minWidth: 96,
  },
  siteText: { color: '#FFF3D6', fontWeight: '900', fontSize: 12 },
  siteBar: {
    width: 80,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginVertical: 3,
  },
  siteFill: { height: '100%', backgroundColor: '#E0A526' },
  siteGem: { color: '#D9C8FF', fontWeight: '800', fontSize: 10 },
  zoneSign: {
    position: 'absolute',
    width: 160,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(36,22,58,0.9)',
    borderWidth: 2,
    borderColor: '#C9B6FF',
  },
  zoneTitle: { color: '#FFE9A8', fontWeight: '900', fontSize: 13 },
  zoneName: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  zoneLock: { color: '#C9B6FF', fontSize: 10, fontWeight: '700', marginTop: 2 },
  mealBanner: {
    position: 'absolute',
    bottom: 96,
    alignSelf: 'center',
    backgroundColor: 'rgba(43,26,14,0.85)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  mealText: { color: '#FFE9B8', fontWeight: '800', fontSize: 12 },
  map: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: MAP_W,
    height: MAP_H,
    transformOrigin: 'left top',
  },
  label: {
    position: 'absolute',
    width: 140,
    alignItems: 'center',
    backgroundColor: 'rgba(43,27,16,0.88)',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.goldDark,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  labelName: { color: colors.parchment, fontWeight: '800', fontSize: 11 },
  labelLvl: { color: colors.candle },
  labelSub: { color: colors.candle, fontSize: 10, fontWeight: '600' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF4D3D',
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  coffer: { position: 'absolute', width: COFFER, alignItems: 'center' },
  cofferBubble: {
    width: COFFER,
    height: COFFER,
    borderRadius: COFFER / 2,
    backgroundColor: '#FFF3C4',
    borderWidth: 3,
    borderColor: '#E3A92B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  cofferTail: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#E3A92B',
  },
  cofferIcon: { fontSize: 22 },
  cofferFull: { backgroundColor: '#FFD86B', borderColor: '#C0392B' },
  cofferPill: {
    position: 'absolute',
    bottom: -4,
    minWidth: 40,
    paddingHorizontal: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(43,26,14,0.9)',
    borderWidth: 1,
    borderColor: '#FFD86B',
    alignItems: 'center',
  },
  cofferPillFull: { backgroundColor: '#C0392B' },
  cofferText: { fontWeight: '900', fontSize: 10, color: '#FFF3C4' },
  sign: {
    position: 'absolute',
    width: 130,
    alignItems: 'center',
    backgroundColor: 'rgba(90,58,34,0.92)',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#C9A27A',
    paddingVertical: 3,
  },
  signText: { color: colors.parchment, fontWeight: '800', fontSize: 11 },
  signPrice: { color: colors.candle, fontWeight: '800', fontSize: 12 },
  signYear: { color: colors.parchmentDark, fontSize: 9 },
  mark: { position: 'absolute', width: 120, textAlign: 'center', fontSize: 22 },
  zoomCol: { position: 'absolute', right: 12, bottom: 16, gap: 10 },
  zoomBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(43,27,16,0.88)',
    borderWidth: 2,
    borderColor: colors.goldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: { color: colors.candle, fontSize: 24, fontWeight: '900' },
  collectAll: {
    position: 'absolute',
    left: 12,
    bottom: 16,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: 'rgba(43,27,16,0.88)',
    borderWidth: 2,
    borderColor: colors.goldDark,
    justifyContent: 'center',
  },
  collectText: { color: colors.candle, fontWeight: '900' },
  floatBox: { position: 'absolute', width: 120, height: 60 },
});
