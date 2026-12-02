import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COURSE_IDS, COURSES } from '../data/courses';
import { MANAGERS } from '../data/managers';
import { ANNEXES } from '../data/annexes';
import {
  annexLevel,
  annexUnlocked,
  courseCost,
  dormCost,
  dormCount,
  examCost,
  managerCost,
} from '../engine';
import { t } from '../i18n';
import { BuyButton, Title } from '../ui/kit';
import { colors, formatDuration, radius, space } from '../ui/theme';
import { useGame, useTick } from '../state/store';

export function ShopScreen() {
  useTick();
  const game = useGame((s) => s.game);
  const store = useGame.getState();
  const ownedCourses = COURSE_IDS.filter((id) => game.stations[`course-${id}`]);
  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.content}>
      <Pressable style={styles.gemBtn} onPress={() => store.openPanel('gems')}>
        <Text style={styles.gemBtnText}>💎 Boutique de Diamants</Text>
        <Text style={styles.gemBtnSub}>Pierre philosophale, Sablier de Chronos, trésors…</Text>
      </Pressable>
      <Title>{t('shop.rooms')}</Title>
      {COURSE_IDS.map((id) => {
        const def = COURSES[id];
        const owned = !!game.stations[`course-${id}`];
        const sub = `1 place à l’ouverture · ${formatDuration(def.duration)} · ${def.reward} 💰 · ${t('shop.yearMin', { n: def.yearMin })}`;
        if (owned) {
          return (
            <View key={id} style={styles.owned}>
              <Text style={styles.ownedText}>
                {def.icon} {t(`course.${id}`)}
              </Text>
              <Text style={styles.ownedTag}>✓ {t('shop.owned')}</Text>
            </View>
          );
        }
        return (
          <BuyButton
            key={id}
            icon={def.icon}
            label={t(`course.${id}`)}
            sub={sub}
            cost={courseCost(game, id)}
            coins={game.coins}
            onPress={() => store.buyCourse(id)}
          />
        );
      })}
      {game.stations.exam ? (
        <View style={styles.owned}>
          <Text style={styles.ownedText}>📝 Salle des Examens</Text>
          <Text style={styles.ownedTag}>✓ {t('shop.owned')}</Text>
        </View>
      ) : (
        <BuyButton
          icon="📝"
          label="Salle des Examens"
          sub="Examen final : diplôme, métier et grade selon les matières suivies"
          cost={examCost(game)}
          coins={game.coins}
          onPress={() => store.buyExam()}
        />
      )}
      <Title style={{ marginTop: space.lg }}>🏪 Boutiques et ailes</Title>
      <Text style={styles.note}>
        Autour de l’école : les boutiques rapportent selon le nombre d’élèves, les ailes améliorent
        toute l’école. Touche-les aussi directement sur la carte.
      </Text>
      {ANNEXES.map((a) => {
        const lvl = annexLevel(game, a.id);
        const open = annexUnlocked(game, a);
        return (
          <Pressable
            key={a.id}
            style={[styles.owned, !open && { opacity: 0.5 }]}
            onPress={() => store.openAnnex(a.id)}
          >
            <Text style={styles.ownedText}>
              {a.icon} {a.name}
            </Text>
            <Text style={styles.ownedTag}>
              {lvl > 0 ? `Niv. ${lvl}` : open ? 'À construire ›' : `🔒 ${a.unlockRooms} salles`}
            </Text>
          </Pressable>
        );
      })}
      <Title style={{ marginTop: space.lg }}>{t('shop.dorms')}</Title>
      <BuyButton
        icon="🛏️"
        label={`${t('shop.newDorm')} (${dormCount(game)})`}
        sub="4 lits · plus de places de sommeil, plus d’élèves accueillis"
        cost={dormCost(game)}
        coins={game.coins}
        onPress={() => store.buyDorm()}
      />
      <Title style={{ marginTop: space.lg }}>👔 {t('shop.managers')}</Title>
      <Text style={styles.note}>{t('room.managerSub')}</Text>
      {ownedCourses.map((id) => {
        const sid = `course-${id}`;
        if (game.managers[sid]) {
          return (
            <View key={id} style={styles.owned}>
              <Text style={styles.ownedText}>
                {COURSES[id].icon} {MANAGERS[id]}
              </Text>
              <Text style={styles.ownedTag}>✓</Text>
            </View>
          );
        }
        return (
          <BuyButton
            key={id}
            icon={COURSES[id].icon}
            label={MANAGERS[id]}
            sub={t(`course.${id}`)}
            cost={managerCost(game, sid)}
            coins={game.coins}
            onPress={() => store.hireManager(sid)}
          />
        );
      })}
      <Text style={styles.note}>
        Lits, décoration, matériel, fournisseurs et professeurs arrivent au jalon J5.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  gemBtn: {
    backgroundColor: '#4B3A8A',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: '#7FD3FF',
    padding: space.md,
    alignItems: 'center',
    marginBottom: space.md,
  },
  gemBtnText: { color: '#E8F7FF', fontWeight: '900', fontSize: 17 },
  gemBtnSub: { color: '#B9B0D9', fontSize: 12 },
  bg: { flex: 1, backgroundColor: colors.parchmentDark },
  content: { padding: space.lg },
  owned: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: space.md,
    marginVertical: space.xs,
    borderRadius: radius.md,
    backgroundColor: colors.parchment,
    borderWidth: 1,
    borderColor: colors.woodLight,
  },
  ownedText: { flex: 1, fontWeight: '600', color: colors.ink },
  ownedTag: { color: colors.good, fontWeight: '700' },
  note: { marginVertical: space.sm, color: colors.inkSoft, fontStyle: 'italic' },
});
