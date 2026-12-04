import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COURSES } from '../data/courses';
import { CLUB_RULES, CLUBS, SPECIALTY, ZONES, zoneCourses } from '../data/zones';
import {
  canUnlockZone,
  clubCost,
  clubLevel,
  clubMembersNeeded,
  clubsOpen,
  specialtyCost,
  specialtyLevel,
  zoneRequirements,
  zoneUnlocked,
} from '../engine';
import { t } from '../i18n';
import { useGame, useTick } from '../state/store';
import { formatNumber, radius, space } from './theme';

/** Fenêtre des Zones du domaine (ouverture, spécialités) et des Clubs d'élèves. */
export function ZonesPanel() {
  useTick();
  const open = useGame((s) => s.panel === 'zones');
  const game = useGame((s) => s.game);
  useGame((s) => s.rev);
  const [tab, setTab] = useState<'zones' | 'clubs'>('zones');
  if (!open) return null;
  const store = useGame.getState();
  const close = () => store.openPanel(null);
  const students = Object.keys(game.students).length;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.tabs}>
            {(['zones', 'clubs'] as const).map((k) => (
              <Pressable
                key={k}
                onPress={() => setTab(k)}
                style={[styles.tab, tab === k && styles.tabOn]}
              >
                <Text style={styles.tabText}>{k === 'zones' ? '🗺️ Zones' : '🎪 Clubs'}</Text>
              </Pressable>
            ))}
            <View style={{ flex: 1 }} />
            <Pressable onPress={close} style={styles.x}>
              <Text style={styles.xText}>✕</Text>
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ gap: space.sm }}>
            {tab === 'zones'
              ? ZONES.map((z) => {
                  const unlocked = zoneUnlocked(game, z.id);
                  const req = zoneRequirements(game, z.id);
                  const spec = specialtyLevel(game, z.id);
                  const specCost = specialtyCost(game, z.id);
                  const courses = zoneCourses(z.id);
                  return (
                    <View key={z.id} style={[styles.zone, !unlocked && styles.zoneLocked]}>
                      <Text style={styles.zoneTitle}>
                        {z.icon} Zone {z.id} · {z.name}
                      </Text>
                      <Text style={styles.sub}>{z.desc}</Text>
                      <Text style={styles.courses}>
                        {courses.map((c) => `${COURSES[c].icon} ${t(`course.${c}`)}`).join('  ·  ')}
                      </Text>
                      {unlocked ? (
                        <>
                          <Text style={styles.line}>
                            ⭐ Spécialité niv. {spec}/{SPECIALTY.max} : +
                            {Math.round(spec * SPECIALTY.coinPerLevel * 100)} % 💰 sur ses matières
                          </Text>
                          {specCost !== null ? (
                            <Pressable
                              style={[styles.btn, game.coins < specCost && styles.btnOff]}
                              onPress={() => store.upgradeSpecialty(z.id)}
                            >
                              <Text style={styles.btnText}>
                                Améliorer (+{Math.round(SPECIALTY.coinPerLevel * 100)} %) ·{' '}
                                {formatNumber(specCost)} 💰
                              </Text>
                            </Pressable>
                          ) : (
                            <Text style={styles.max}>Spécialité au maximum ✨</Text>
                          )}
                        </>
                      ) : (
                        <>
                          {req.total ? (
                            <Text style={[styles.line, req.built >= req.total && styles.ok]}>
                              {req.built >= req.total ? '✅' : '▫️'} Matières de la Zone {z.id - 1}{' '}
                              construites : {req.built}/{req.total}
                            </Text>
                          ) : null}
                          <Text style={[styles.line, req.grads >= req.needGrads && styles.ok]}>
                            {req.grads >= req.needGrads ? '✅' : '▫️'} Diplômé·es :{' '}
                            {formatNumber(req.grads)}/{req.needGrads}
                          </Text>
                          <Pressable
                            style={[styles.btn, !canUnlockZone(game, z.id) && styles.btnOff]}
                            onPress={() => store.unlockZone(z.id) && close()}
                          >
                            <Text style={styles.btnText}>
                              🔓 Ouvrir la zone · {formatNumber(req.price)} 💰
                            </Text>
                          </Pressable>
                        </>
                      )}
                    </View>
                  );
                })
              : null}
            {tab === 'clubs' ? (
              <>
                <Text style={styles.sub}>
                  {clubsOpen(game)
                    ? `Les clubs recrutent parmi vos élèves présents (${students} en ce moment). Chaque niveau : +${Math.round(CLUB_RULES.coinPerLevel * 100)} % 💰 sur les matières du club.`
                    : '🔒 La Maison des Clubs se trouve dans la Zone 2 (Aile des Runes). Ouvrez-la d’abord !'}
                </Text>
                {CLUBS.map((c) => {
                  const lvl = clubLevel(game, c.id);
                  const cost = clubCost(game, c.id);
                  const need = clubMembersNeeded(c.id, lvl + 1);
                  const enough = students >= need;
                  return (
                    <View key={c.id} style={[styles.zone, !clubsOpen(game) && styles.zoneLocked]}>
                      <Text style={styles.zoneTitle}>
                        {c.icon} {c.name} · niv. {lvl}/{CLUB_RULES.max}
                      </Text>
                      <Text style={styles.sub}>{c.desc}</Text>
                      {cost !== null ? (
                        <>
                          <Text style={[styles.line, enough && styles.ok]}>
                            👥 Membres nécessaires : {need} élèves ({students} présents)
                          </Text>
                          <Pressable
                            style={[styles.btn, (!enough || game.coins < cost) && styles.btnOff]}
                            onPress={() => store.upgradeClub(c.id)}
                          >
                            <Text style={styles.btnText}>
                              {lvl ? 'Améliorer' : 'Fonder'} · {formatNumber(cost)} 💰
                            </Text>
                          </Pressable>
                        </>
                      ) : clubsOpen(game) ? (
                        <Text style={styles.max}>Club au maximum ✨</Text>
                      ) : null}
                    </View>
                  );
                })}
              </>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.md,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#F6ECD6',
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
    borderWidth: 3,
    borderColor: '#8A5A2B',
  },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#E2D3B2' },
  tabOn: { backgroundColor: '#8A5A2B' },
  tabText: { fontWeight: '900', color: '#3A2410' },
  x: { padding: 6 },
  xText: { fontSize: 18, fontWeight: '900', color: '#5A3A1A' },
  zone: {
    backgroundColor: '#FFF8E8',
    borderRadius: radius.md,
    padding: space.sm,
    gap: 4,
    borderWidth: 1,
    borderColor: '#D9C29A',
  },
  zoneLocked: { backgroundColor: '#ECE4F4', borderColor: '#B8A8D8' },
  zoneTitle: { fontWeight: '900', fontSize: 15, color: '#3A2410' },
  sub: { fontSize: 12, color: '#6A5236' },
  courses: { fontSize: 12, color: '#3A2410', fontWeight: '700' },
  line: { fontSize: 12, color: '#6A5236', fontWeight: '700' },
  ok: { color: '#2E7D32' },
  max: { fontSize: 12, color: '#8A5A2B', fontWeight: '800' },
  btn: {
    marginTop: 4,
    backgroundColor: '#3E8E41',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  btnOff: { backgroundColor: '#A9A39A' },
  btnText: { color: 'white', fontWeight: '900', fontSize: 13 },
});
