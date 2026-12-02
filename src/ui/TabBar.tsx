import { Pressable, StyleSheet, Text, View } from 'react-native';
import { pendingRewards, talentPointsFree } from '../engine';
import { t } from '../i18n';
import { useGame } from '../state/store';
import { colors, TOUCH } from './theme';

export type Tab = 'school' | 'shop' | 'students' | 'houses' | 'more';
const TABS: { id: Tab; icon: string }[] = [
  { id: 'school', icon: '🏰' },
  { id: 'shop', icon: '🛒' },
  { id: 'students', icon: '🎓' },
  { id: 'houses', icon: '🏆' },
  { id: 'more', icon: '☰' },
];

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  // Pastille sur « Plus » : succès à récupérer ou points de talent à dépenser.
  const game = useGame((s) => s.game);
  useGame((s) => s.rev);
  const badge = pendingRewards(game) + (talentPointsFree(game) > 0 ? 1 : 0);
  return (
    <View style={styles.bar}>
      {TABS.map((x) => (
        <Pressable
          key={x.id}
          onPress={() => onChange(x.id)}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === x.id }}
          style={[styles.tab, tab === x.id && styles.active]}
        >
          <Text style={styles.icon}>{x.icon}</Text>
          {x.id === 'more' && badge > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
          <Text style={[styles.label, tab === x.id && { color: colors.candle }]}>
            {t(`tab.${x.id}`)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 4,
    right: '28%',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#D9412B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontWeight: '900', fontSize: 11 },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.woodDark,
    borderTopWidth: 3,
    borderTopColor: colors.goldDark,
  },
  tab: { flex: 1, minHeight: TOUCH + 8, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: colors.wood },
  icon: { fontSize: 20 },
  label: { fontSize: 11, color: colors.parchment, fontWeight: '600' },
});
