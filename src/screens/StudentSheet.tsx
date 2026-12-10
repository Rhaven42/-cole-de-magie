import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { HOUSES } from '../data/houses';
import { CAREERS, FAVORITE, GRADES, YEARS } from '../data/progression';
import { chooseCareer, coursesForYear, distinctCourses, gradeOf, type Student } from '../engine';
import { MAP_VIEW } from '../ui/DecorEditor';
import { WALKER_POS } from '../ui/Walker';
import { t } from '../i18n';
import { Chibi } from '../ui/Chibi';
import { Crest } from '../ui/Crest';
import { Bar, stationName, Title } from '../ui/kit';
import { colors, formatDuration, radius, space } from '../ui/theme';
import { useGame, useTick } from '../state/store';

export function activityLabel(s: Student): string {
  const game = useGame.getState().game;
  const a = s.activity;
  if (a.mode === 'free') return t('state.free');
  const st = game.stations[a.stationId];
  const place = st ? stationName(st) : '?';
  return a.mode === 'queue' ? t('state.queue', { place }) : t('state.service', { place });
}

export function Gauge({ label, v, color }: { label: string; v: number; color: string }) {
  return (
    <View style={styles.gauge}>
      <Text style={styles.gaugeLabel}>{label}</Text>
      <View style={{ flex: 1 }}>
        <Bar value={v / 100} color={color} height={8} />
      </View>
      <Text style={styles.gaugeVal}>{Math.round(v)}</Text>
    </View>
  );
}

/** Contenu de la fiche élève (réutilisé dans la liste des élèves). */
export function StudentDetails({ s }: { s: Student }) {
  const subjects = Object.entries(s.passedBy)
    .filter((e) => (e[1] ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  const fav = subjects[0];
  const career = chooseCareer(s);
  const game = useGame.getState().game;
  const grade = gradeOf(s);
  const next = GRADES.find((g) => g.min > distinctCourses(s));
  const isFav = game.favorite === s.id;
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.badges}>
        {isFav ? <Text style={[styles.badge, styles.badgeFav]}>⭐ Préféré·e</Text> : null}
        {s.star ? <Text style={[styles.badge, styles.badgeStar]}>🌟 Élève doué·e ×3</Text> : null}
        <Text style={styles.badge}>🎖️ {grade.label}</Text>
      </View>
      <Text style={styles.sub}>
        {s.house ? t(`house.${s.house}`) : t('students.unsorted')} · {t(`trait.${s.trait}`)}
      </Text>
      <Text style={styles.line}>
        {t('student.year', { n: s.year, p: s.yearPassed, t: coursesForYear(s.year) })}
      </Text>
      <Bar value={s.yearPassed / coursesForYear(s.year)} color={colors.gold} height={8} />
      {s.year >= YEARS.max ? <Text style={styles.sub}>⭐ {t('student.advanced')}</Text> : null}
      <Text style={styles.sub}>
        {t('students.passed', { n: s.coursesPassed })} · {s.xp} XP
      </Text>
      {fav ? (
        <Text style={styles.sub}>{t('student.favorite', { c: t(`course.${fav[0]}`) })}</Text>
      ) : null}
      {subjects.length ? (
        <View style={styles.chips}>
          {subjects.slice(0, 6).map(([c, n]) => (
            <Text key={c} style={styles.chip}>
              {t(`course.${c}`)} ×{n}
            </Text>
          ))}
        </View>
      ) : null}
      <Text style={styles.sub}>
        🎖️ Grade visé : {grade.label}
        {next
          ? ` · encore ${next.min - distinctCourses(s)} matière(s) pour ${next.label}`
          : ' (le plus haut !)'}
      </Text>
      <Text style={styles.sub}>
        🕰️ À l’école depuis {formatDuration(Math.max(0, game.time - s.arrivedAt))}
      </Text>
      {isFav ? (
        <Text style={styles.favLine}>
          ⭐ Rapporte +{Math.round((FAVORITE.coinMult - 1) * 100)} % d’Éclats ; récompense de
          diplôme ×{FAVORITE.gradCoinMult}.
        </Text>
      ) : null}
      {fav ? (
        <Text style={styles.sub}>
          {CAREERS[career].icon} {t('student.career', { c: t(`career.${career}`) })}
        </Text>
      ) : null}
      <Text style={styles.sub}>📍 {activityLabel(s)}</Text>
      <Gauge label={t('students.fatigue')} v={s.fatigue} color="#7FA7D9" />
      <Gauge label={t('students.hunger')} v={Math.min(s.hunger, 100)} color="#E39B4F" />
      <Gauge label={t('students.mood')} v={s.mood} color={colors.good} />
    </View>
  );
}

/** Fiche ouverte en touchant un élève sur la carte. */
export function StudentSheet() {
  useTick();
  const id = useGame((s) => s.student);
  const game = useGame((s) => s.game);
  const s = id !== null ? game.students[id] : undefined;
  if (id === null) return null;
  const close = () => useGame.getState().selectStudent(null);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={[styles.sheet, s?.house && { borderColor: HOUSES[s.house].color }]}>
        {s ? (
          <>
            <View style={styles.head}>
              <Chibi student={s} size={52} />
              <View style={{ flex: 1, marginHorizontal: space.md }}>
                <Title>{s.name}</Title>
              </View>
              {s.house ? <Crest house={s.house} size={48} /> : null}
            </View>
            <View style={styles.actions}>
              <Pressable
                style={[styles.act, game.favorite === s.id && styles.actOn]}
                onPress={() => useGame.getState().setFavorite(game.favorite === s.id ? null : s.id)}
                accessibilityRole="button"
              >
                <Text style={styles.actText}>
                  {game.favorite === s.id ? '⭐ Préféré·e' : '☆ Préféré·e'}
                </Text>
              </Pressable>
              <Pressable
                style={styles.act}
                onPress={() => {
                  const p = WALKER_POS.get(s.id);
                  close();
                  if (p) MAP_VIEW.focus(p.x, p.y - 30);
                }}
                accessibilityRole="button"
              >
                <Text style={styles.actText}>👁 Voir sur la carte</Text>
              </Pressable>
            </View>
            <StudentDetails s={s} />
          </>
        ) : (
          <Text style={styles.line}>🎓 Cet élève a quitté l’école (diplômé·e !).</Text>
        )}
        <Pressable style={styles.btn} onPress={close}>
          <Text style={styles.btnText}>{t('room.close')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    backgroundColor: colors.parchment,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 5,
    borderColor: colors.woodLight,
    padding: space.lg,
    gap: space.sm,
  },
  head: { flexDirection: 'row', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: space.sm },
  act: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.md,
    backgroundColor: colors.parchmentDark,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  actOn: { backgroundColor: '#FFE9A8' },
  actText: { fontWeight: '800', color: colors.ink, fontSize: 13 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.ink,
    backgroundColor: colors.parchmentDark,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  badgeFav: { backgroundColor: '#FFE9A8' },
  badgeStar: { backgroundColor: '#FFF3C4' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  chip: {
    fontSize: 11,
    color: colors.inkSoft,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  favLine: { color: '#8A5A2B', fontWeight: '700', fontSize: 12 },
  sub: { color: colors.inkSoft, fontSize: 13 },
  line: { color: colors.ink, fontWeight: '700' },
  gauge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gaugeLabel: { width: 60, fontSize: 12, color: colors.inkSoft },
  gaugeVal: { width: 28, textAlign: 'right', fontSize: 12, color: colors.ink },
  btn: {
    marginTop: space.sm,
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.woodLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: colors.white, fontWeight: '800' },
});
