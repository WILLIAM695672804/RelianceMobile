import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { formatNumber, formatRating } from '@/shared/format';
import {
  Avatar,
  BackButton,
  Card,
  DetailHeader,
  Icon,
  Screen,
  Section,
  Text,
  type IconName,
} from '@/shared/ui';

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface BadgeSummary {
  id: string;
  name: string;
  icon: IconName;
  rarity: BadgeRarity;
  description: string;
  earned: boolean;
  /** Avancement vers l'obtention, de 0 à 1. */
  progress: number;
  earnedOn?: string;
}

export interface RankStep {
  name: string;
  min: number;
}

export interface ReputationViewProps {
  name: string;
  points: number;
  ranks: readonly RankStep[];
  stats: readonly { value: string; label: string; detail: string }[];
  badges: readonly BadgeSummary[];
  onBack: () => void;
  onBadge: (badge: BadgeSummary) => void;
  onLeaderboard?: () => void;
}

function BadgeTile({ badge, onPress }: { badge: BadgeSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${badge.name}, ${t(`reviews:standing.rarity.${badge.rarity}`)}${badge.earned ? '' : `, ${t('reviews:standing.locked')}`}`}
      onPress={onPress}
      style={{
        width: '31%',
        alignItems: 'center',
        gap: 6,
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: badge.rarity === 'common' ? theme.colors.border : theme.colors.primary,
        backgroundColor: theme.colors.surface,
        opacity: badge.earned ? 1 : 0.55,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: badge.earned ? theme.colors.primary : theme.colors.surfaceHigh,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon
          name={badge.earned ? badge.icon : 'lock'}
          size={22}
          tone={badge.earned ? 'onPrimary' : 'muted'}
        />
      </View>
      <Text
        variant="caption"
        align="center"
        numberOfLines={2}
        style={{ color: theme.colors.text, fontFamily: theme.fontFamily.bodySemiBold }}
      >
        {badge.name}
      </Text>
      <Text
        variant="eyebrow"
        tone={badge.rarity === 'common' ? 'muted' : 'primary'}
        style={{ fontSize: 9, letterSpacing: 0.6 }}
      >
        {t(`reviews:standing.rarity.${badge.rarity}`)}
      </Text>
    </Pressable>
  );
}

/** Rang, statistiques et badges (maquette `ReputationScreen`), présentation pure. */
export function ReputationView(props: ReputationViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const currentIndex = props.ranks.reduce(
    (found, rank, index) => (props.points >= rank.min ? index : found),
    0,
  );
  const current = props.ranks[currentIndex]!;
  const next = props.ranks[currentIndex + 1];
  const progress = next ? (props.points - current.min) / (next.min - current.min) : 1;
  const earned = props.badges.filter((badge) => badge.earned);
  const pending = props.badges.filter((badge) => !badge.earned);

  return (
    <Screen testID="reputation">
      <DetailHeader title={t('reviews:standing.title')} onBack={props.onBack} />
      <View style={{ padding: 16 }}>
        <View
          style={{
            borderRadius: 24,
            padding: 20,
            backgroundColor: theme.colors.primary,
            overflow: 'hidden',
          }}
        >
          {[230, 160, 90].map((size, index) => (
            <View
              key={size}
              style={{
                position: 'absolute',
                top: 40 - size / 2,
                right: 50 - size / 2,
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: index === 2 ? 0 : 1,
                borderColor: 'rgba(255, 255, 255, 0.25)',
                backgroundColor: index === 2 ? 'rgba(255, 255, 255, 0.15)' : undefined,
              }}
            />
          ))}
          <Text
            variant="eyebrow"
            style={{ color: theme.colors.onPrimary, opacity: 0.8, letterSpacing: 1 }}
          >
            {t('reviews:standing.rank')}
          </Text>
          <Text
            variant="display"
            style={{ color: theme.colors.onPrimary, fontSize: 36, lineHeight: 42 }}
          >
            {current.name}
          </Text>
          <View
            accessible
            accessibilityLabel={t('reviews:standing.points', { count: props.points })}
            style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 }}
          >
            <Text
              variant="display"
              style={{ color: theme.colors.onPrimary, fontSize: 52, lineHeight: 58 }}
            >
              {formatNumber(props.points)}
            </Text>
            <Text variant="label" style={{ color: theme.colors.onPrimary, opacity: 0.8 }}>
              {t('reviews:standing.pointsUnit')}
            </Text>
          </View>
          {next ? (
            <Text
              variant="caption"
              style={{ color: theme.colors.onPrimary, opacity: 0.85, marginTop: 8 }}
            >
              {t('reviews:standing.toNext', { count: next.min - props.points, rank: next.name })}
            </Text>
          ) : null}
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            style={{
              height: 8,
              borderRadius: 4,
              backgroundColor: 'rgba(255, 255, 255, 0.25)',
              marginTop: 8,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${Math.round(progress * 100)}%`,
                height: '100%',
                borderRadius: 4,
                backgroundColor: '#ffffff',
              }}
            />
          </View>
        </View>
      </View>

      <Section title={t('reviews:standing.ladder')}>
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16 }}>
          {props.ranks.map((rank, index) => {
            const reached = index <= currentIndex;
            const active = index === currentIndex;
            return (
              <View
                key={rank.name}
                accessible
                accessibilityLabel={`${rank.name}, ${t('reviews:standing.points', { count: rank.min })}`}
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 3,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                  backgroundColor: active ? theme.tint.primary : theme.colors.surface,
                  opacity: reached ? 1 : 0.5,
                }}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: reached ? theme.colors.primary : theme.colors.surfaceHigh,
                  }}
                >
                  {reached ? <Icon name="check" size={11} tone="onPrimary" /> : null}
                </View>
                <Text
                  variant="caption"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{
                    fontSize: 10,
                    color: theme.colors.text,
                    fontFamily: theme.fontFamily.bodyBold,
                  }}
                >
                  {rank.name}
                </Text>
                <Text variant="caption" tone="muted" style={{ fontSize: 10, lineHeight: 12 }}>
                  {formatNumber(rank.min)}
                </Text>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title={t('reviews:standing.stats')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20 }}>
          {props.stats.map((stat) => (
            <Card key={stat.label} padding={14} style={{ width: '47%', flexGrow: 1 }}>
              <Text variant="display" style={{ fontSize: 26, lineHeight: 32 }}>
                {stat.value}
              </Text>
              <Text variant="labelStrong">{stat.label}</Text>
              <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                {stat.detail}
              </Text>
            </Card>
          ))}
        </View>
      </Section>

      {earned.length > 0 ? (
        <Section title={t('reviews:standing.earned', { count: earned.length })}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 }}>
            {earned.map((badge) => (
              <BadgeTile key={badge.id} badge={badge} onPress={() => props.onBadge(badge)} />
            ))}
          </View>
        </Section>
      ) : null}

      {pending.length > 0 ? (
        <Section title={t('reviews:standing.inProgress')}>
          <View style={{ paddingHorizontal: 20, gap: 8 }}>
            {pending.map((badge) => (
              <Card
                key={badge.id}
                padding={14}
                onPress={() => props.onBadge(badge)}
                accessibilityLabel={badge.name}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      backgroundColor: theme.tint.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name={badge.icon} size={18} tone="primary" />
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text variant="labelStrong">{badge.name}</Text>
                      <Text
                        variant="caption"
                        tone="muted"
                      >{`${Math.round(badge.progress * 100)} %`}</Text>
                    </View>
                    <View
                      style={{
                        height: 4,
                        borderRadius: 2,
                        backgroundColor: theme.colors.border,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          width: `${Math.round(badge.progress * 100)}%`,
                          height: '100%',
                          backgroundColor: theme.colors.primary,
                        }}
                      />
                    </View>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}

      {props.onLeaderboard ? (
        <View style={{ paddingHorizontal: 20 }}>
          <Card
            padding={14}
            onPress={props.onLeaderboard}
            accessibilityLabel={t('reviews:standing.leaderboard')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="badge" size={20} tone="primary" />
              <Text variant="labelStrong" style={{ flex: 1 }}>
                {t('reviews:standing.leaderboard')}
              </Text>
              <Icon name="chevronR" size={16} tone="muted" />
            </View>
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

export interface BadgeViewProps {
  badge: BadgeSummary;
  facts: readonly { label: string; value: string }[];
  onBack: () => void;
}

/** Détail d'un badge (maquette `BadgeDetailScreen`), présentation pure. */
export function BadgeView({ badge, facts, onBack }: BadgeViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Screen testID="badge">
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <BackButton close onPress={onBack} />
      </View>
      <View style={{ alignItems: 'center', padding: 20, gap: 8 }}>
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <View
            style={{
              width: 176,
              height: 176,
              borderRadius: 88,
              borderWidth: 4,
              borderColor: badge.earned ? theme.colors.primary : theme.colors.border,
              padding: 8,
            }}
          >
            <View
              style={{
                flex: 1,
                borderRadius: 80,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: badge.earned ? theme.colors.primary : theme.colors.surfaceHigh,
              }}
            >
              <Icon name={badge.icon} size={70} tone={badge.earned ? 'onPrimary' : 'muted'} />
            </View>
          </View>
          <View
            style={{
              position: 'absolute',
              bottom: -10,
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: badge.earned ? theme.colors.primary : theme.colors.textMuted,
            }}
          >
            <Text
              variant="eyebrow"
              style={{ fontSize: 10, letterSpacing: 1, color: theme.colors.background }}
            >
              {t(`reviews:standing.rarity.${badge.rarity}`)}
            </Text>
          </View>
        </View>
        <Text variant="display" align="center" accessibilityRole="header">
          {badge.name}
        </Text>
        <Text variant="body" tone="muted" align="center" style={{ fontSize: 14 }}>
          {badge.description}
        </Text>
        {!badge.earned ? (
          <Text variant="labelStrong" tone="primary">
            {t('reviews:standing.progress', { percent: Math.round(badge.progress * 100) })}
          </Text>
        ) : null}
      </View>
      <View style={{ paddingHorizontal: 20 }}>
        <Card padding={0}>
          {facts.map((fact, index) => (
            <View
              key={fact.label}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                padding: 14,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: theme.colors.divider,
              }}
            >
              <Text variant="label" tone="muted">
                {fact.label}
              </Text>
              <Text variant="labelStrong">{fact.value}</Text>
            </View>
          ))}
        </Card>
      </View>
    </Screen>
  );
}

export interface LeaderEntry {
  photo?: string | null;
  id: string;
  name: string;
  skill: string;
  rating: number;
  reviews: number;
  isMe?: boolean;
}

export interface LeaderboardViewProps {
  area: string;
  entries: readonly LeaderEntry[];
  onBack: () => void;
  onOpen?: (entry: LeaderEntry) => void;
}

/** Classement par note reçue (maquette `LeaderboardScreen`), présentation pure. */
export function LeaderboardView({ area, entries, onBack, onOpen }: LeaderboardViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const podium = entries.length >= 3 ? entries.slice(0, 3) : [];
  return (
    <Screen testID="classement">
      <DetailHeader eyebrow={area} title={t('reviews:standing.leaderboard')} onBack={onBack} />
      {podium.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 8,
            paddingHorizontal: 20,
            paddingTop: 24,
          }}
        >
          {PODIUM_ORDER.map((rank) => (
            <PodiumStep
              key={podium[rank]!.id}
              rank={rank}
              entry={podium[rank]!}
              onPress={onOpen ? () => onOpen(podium[rank]!) : undefined}
            />
          ))}
        </View>
      ) : null}
      <View style={{ padding: 20, gap: 8 }}>
        {entries.slice(podium.length).map((entry, position) => {
          const index = position + podium.length;
          return (
            <Card
              key={entry.id}
              padding={14}
              onPress={onOpen ? () => onOpen(entry) : undefined}
              accessibilityLabel={`${index + 1}. ${entry.name}`}
              style={
                entry.isMe ? { borderColor: theme.colors.primary, borderWidth: 1.5 } : undefined
              }
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text
                  variant="title"
                  tone={index < 3 ? 'primary' : 'muted'}
                  style={{ width: 28, textAlign: 'center' }}
                >
                  {String(index + 1)}
                </Text>
                <Avatar name={entry.name} uri={entry.photo} size={40} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="labelStrong" numberOfLines={1}>
                    {entry.name}
                  </Text>
                  <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                    {entry.skill}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="star" size={13} tone="warning" />
                    <Text variant="labelStrong">{formatRating(entry.rating)}</Text>
                  </View>
                  <Text variant="caption" tone="muted" style={{ fontSize: 10 }}>
                    {t('reviews:standing.reviews', { count: entry.reviews })}
                  </Text>
                </View>
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

/** Deuxième, premier, troisième : ordre d'affichage du podium. */
const PODIUM_ORDER = [1, 0, 2] as const;
const PODIUM_HEIGHT = [116, 88, 76] as const;

function PodiumStep({
  rank,
  entry,
  onPress,
}: {
  rank: 0 | 1 | 2;
  entry: LeaderEntry;
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${rank + 1}. ${entry.name}`}
      accessibilityHint={t('reviews:standing.reviews', { count: entry.reviews })}
      disabled={!onPress}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center' }}
    >
      <View
        style={
          entry.isMe
            ? { padding: 2, borderRadius: 40, borderWidth: 2, borderColor: theme.colors.primary }
            : undefined
        }
      >
        <Avatar name={entry.name} uri={entry.photo} size={rank === 0 ? 56 : 44} />
      </View>
      <Text variant="labelStrong" numberOfLines={1} style={{ marginTop: 6 }}>
        {entry.name.split(' ')[0]!}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          marginTop: 2,
          marginBottom: 8,
        }}
      >
        <Icon name="star" size={11} tone="warning" />
        <Text variant="caption" tone="muted">
          {formatRating(entry.rating)}
        </Text>
      </View>
      <View
        style={{
          alignSelf: 'stretch',
          height: PODIUM_HEIGHT[rank],
          borderTopLeftRadius: 14,
          borderTopRightRadius: 14,
          backgroundColor: theme.colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <Icon name="badge" size={24} color={theme.colors.onPrimary} accent />
        <Text variant="section" tone="onPrimary">
          {String(rank + 1)}
        </Text>
      </View>
    </Pressable>
  );
}
