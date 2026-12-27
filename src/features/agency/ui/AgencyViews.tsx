import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { formatAmount, formatRating } from '@/shared/format';
import {
  Avatar,
  BackButton,
  Button,
  Card,
  ChoiceChip,
  Icon,
  initialsOf,
  Pill,
  RadioMark,
  Screen,
  SearchBar,
  Section,
  StackedAmount,
  Text,
  TopBar,
} from '@/shared/ui';

export interface TeamMember {
  photo?: string | null;
  id: string;
  name: string;
  role: string;
  /** `null` : présence inconnue (le serveur ne l'expose pas). */
  online: boolean | null;
  jobs: number | null;
  rating: number | null;
  /** `null` : charge du jour inconnue. */
  today: number | null;
  kycPending?: boolean;
}

export interface PendingJob {
  id: string;
  client: string;
  service: string;
  zone: string;
  when: string;
  urgent: boolean;
  estimate: number | null;
}

export interface AgencyDashboardViewProps {
  agencyName: string;
  /** Surtitre (ville, statut) ; « Agence · Yaoundé » par défaut. */
  eyebrow?: string;
  stats: readonly { label: string; value: string; detail: string }[];
  alerts: readonly { id: string; message: string }[];
  jobs: readonly PendingJob[];
  team: readonly TeamMember[];
  onTeam: () => void;
  onAssign?: (job: PendingJob) => void;
  onMember: (member: TeamMember) => void;
}

/** Tableau de bord de l'agence (maquette `AgencyDashboardScreen`), présentation pure. */
export function AgencyDashboardView(props: AgencyDashboardViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  // La grande tuile inverse le thème : le vert y change de nuance.
  const wideAccent = theme.scheme === 'dark' ? '#006c49' : '#5ee0a8';
  return (
    <Screen withTabBar testID="tableau-agence">
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 14,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: theme.colors.text,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text variant="section" style={{ color: theme.colors.background }}>
            {initialsOf(props.agencyName)}
          </Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="eyebrow" tone="muted" numberOfLines={1} style={{ letterSpacing: 1 }}>
            {props.eyebrow ?? t('agency:board.eyebrow')}
          </Text>
          <Text variant="section" accessibilityRole="header" numberOfLines={1}>
            {props.agencyName}
          </Text>
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          paddingHorizontal: 20,
          paddingBottom: 16,
        }}
      >
        {props.stats.map((stat, index) => {
          // La troisième mesure occupe toute la largeur, sur fond sombre.
          const wide = index === 2;
          return (
            <Card
              key={stat.label}
              padding={14}
              style={[
                { width: wide ? '100%' : '48.5%' },
                wide
                  ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text }
                  : null,
              ]}
            >
              <Text
                variant="eyebrow"
                numberOfLines={1}
                style={{
                  letterSpacing: 0,
                  color: wide ? theme.colors.background : theme.colors.textMuted,
                  opacity: wide ? 0.7 : 1,
                }}
              >
                {stat.label}
              </Text>
              <Text
                variant={wide ? 'display' : 'title'}
                style={[
                  { color: wide ? theme.colors.background : theme.colors.text, marginVertical: 2 },
                  wide ? { fontSize: 38, lineHeight: 44 } : null,
                ]}
              >
                {stat.value}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {stat.detail.startsWith('+') ? (
                  <Icon name="arrowUp" size={11} color={wide ? wideAccent : theme.colors.success} />
                ) : null}
                <Text
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    flexShrink: 1,
                    fontSize: 11,
                    color: wide ? wideAccent : theme.colors.success,
                  }}
                >
                  {stat.detail}
                </Text>
              </View>
            </Card>
          );
        })}
      </View>
      {props.alerts.length > 0 ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: 16, gap: 8 }}>
          {props.alerts.map((alert) => (
            <View
              key={alert.id}
              accessible
              accessibilityRole="alert"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: `${theme.colors.primary}40`,
                backgroundColor: `${theme.colors.primary}0F`,
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: theme.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="shield" size={16} tone="onPrimary" />
              </View>
              <Text variant="labelStrong" style={{ flex: 1 }}>
                {alert.message}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {props.jobs.length > 0 ? (
        <Section eyebrow={t('agency:board.assignments')} title={t('agency:board.toAssign')}>
          <View style={{ paddingHorizontal: 20, gap: 8 }}>
            {props.jobs.map((job) => (
              <Card
                key={job.id}
                padding={14}
                onPress={props.onAssign ? () => props.onAssign!(job) : undefined}
                accessibilityLabel={`${job.service} · ${job.client}`}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {job.urgent ? (
                    <View
                      style={{
                        width: 4,
                        alignSelf: 'stretch',
                        borderRadius: 2,
                        backgroundColor: theme.colors.primary,
                      }}
                    />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Text variant="labelStrong">{job.service}</Text>
                      {job.urgent ? (
                        <Pill label={t('agency:board.urgent')} tone="danger" size="sm" />
                      ) : null}
                    </View>
                    <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                      {job.client} · {job.zone} · {job.when}
                    </Text>
                  </View>
                  {job.estimate != null ? (
                    <StackedAmount value={job.estimate} unit={t('agency:board.estimateUnit')} />
                  ) : null}
                  {props.onAssign ? <Icon name="chevronR" size={14} tone="muted" /> : null}
                </View>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}
      <Section
        eyebrow={t('agency:board.team')}
        title={t('agency:board.liveStatus')}
        action={
          <Button
            label={t('agency:board.manage')}
            accessibilityLabel={t('agency:board.seeTeam')}
            variant="ghost"
            size="sm"
            onPress={props.onTeam}
          />
        }
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 }}>
          {props.team.map((member) => (
            <Card
              key={member.id}
              padding={12}
              onPress={() => props.onMember(member)}
              accessibilityLabel={member.name}
              style={{ width: '47%', flexGrow: 1 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Avatar name={member.name} uri={member.photo} size={36} />
                {member.online == null ? null : (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      marginTop: 4,
                      backgroundColor: member.online ? theme.colors.success : theme.colors.outline,
                    }}
                  />
                )}
              </View>
              <Text variant="labelStrong" numberOfLines={1} style={{ marginTop: 8 }}>
                {member.name}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1} style={{ fontSize: 11 }}>
                {member.role}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
                {member.today != null ? (
                  <View
                    accessible
                    accessibilityLabel={t('agency:board.today', { count: member.today })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 6 }}
                  >
                    <Icon name="clock" size={12} tone="muted" />
                    <Text variant="caption" tone="muted">
                      {String(member.today)}
                    </Text>
                  </View>
                ) : null}
                {member.rating != null ? (
                  <>
                    <Icon name="star" size={12} tone="warning" />
                    <Text variant="caption" style={{ color: theme.colors.text }}>
                      {formatRating(member.rating)}
                    </Text>
                  </>
                ) : null}
              </View>
            </Card>
          ))}
        </View>
      </Section>
    </Screen>
  );
}

export interface TeamViewProps {
  members: readonly TeamMember[];
  onBack: () => void;
  onMember: (member: TeamMember) => void;
  onAdd?: () => void;
  /** Réserve la place de la barre d'onglets lorsque l'équipe est un onglet. */
  withTabBar?: boolean;
}

/** Annuaire de l'équipe (maquette `AgencyTeamScreen`), présentation pure. */
export function TeamView({ members, onBack, onMember, onAdd, withTabBar }: TeamViewProps) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'online' | 'kyc'>('all');
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const visible = members
    .filter((member) =>
      filter === 'online' ? member.online : filter === 'kyc' ? member.kycPending : true,
    )
    .filter((member) => `${member.name} ${member.role}`.toLowerCase().includes(needle));
  return (
    <Screen withTabBar={withTabBar} testID="equipe">
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 12,
        }}
      >
        <BackButton onPress={onBack} />
        <View style={{ flex: 1 }}>
          <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 1 }}>
            {t('agency:crew.title')}
          </Text>
          <Text variant="section" accessibilityRole="header">
            {t('agency:crew.count', { count: members.length })}
          </Text>
        </View>
        {onAdd ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('agency:crew.add')}
            onPress={onAdd}
            hitSlop={2}
            style={{
              width: 44,
              height: 44,
              borderRadius: theme.radius.tile,
              backgroundColor: theme.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="plus" size={20} tone="onPrimary" />
          </Pressable>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 12 }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onSubmit={() => undefined}
          placeholder={t('agency:crew.search')}
          label={t('agency:crew.search')}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingBottom: 12 }}>
        {(['all', 'online', 'kyc'] as const)
          // Sans information de présence, le filtre « En ligne » n'aurait aucun effet.
          .filter((key) => key !== 'online' || members.some((member) => member.online != null))
          .map((key) => (
            <ChoiceChip
              key={key}
              label={t(`agency:crew.filters.${key}`)}
              selected={filter === key}
              onPress={() => setFilter(key)}
            />
          ))}
      </View>
      <View style={{ paddingHorizontal: 20, gap: 8 }}>
        {visible.map((member) => (
          <Card
            key={member.id}
            padding={14}
            onPress={() => onMember(member)}
            accessibilityLabel={member.name}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={member.name} uri={member.photo} size={44} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="labelStrong" numberOfLines={1}>
                  {member.name}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1} style={{ fontSize: 11 }}>
                  {member.role}
                </Text>
                {member.online == null && member.today == null ? null : (
                  <View
                    style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, marginTop: 2 }}
                  >
                    {member.online == null ? null : (
                      <Text
                        variant="caption"
                        tone={member.online ? 'success' : 'muted'}
                        style={{ fontSize: 11, fontFamily: theme.fontFamily.bodySemiBold }}
                      >
                        {t(member.online ? 'agency:crew.online' : 'agency:crew.offline')}
                      </Text>
                    )}
                    {member.today == null ? null : (
                      <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                        {t('agency:board.today', { count: member.today })}
                      </Text>
                    )}
                  </View>
                )}
              </View>
              {member.kycPending ? <Pill label="KYC" tone="warning" size="sm" /> : null}
              {member.rating == null && member.jobs == null ? null : (
                <View style={{ alignItems: 'flex-end' }}>
                  {member.rating == null ? null : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon name="star" size={12} tone="warning" />
                      <Text variant="labelStrong">{formatRating(member.rating)}</Text>
                    </View>
                  )}
                  {member.jobs == null ? null : (
                    <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                      {t('agency:crew.jobs', { count: member.jobs })}
                    </Text>
                  )}
                </View>
              )}
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

export interface AssignViewProps {
  job: PendingJob;
  members: readonly TeamMember[];
  assigning?: boolean;
  onBack: () => void;
  onAssign: (member: TeamMember) => void;
}

/** Affectation d'une mission à un membre (maquette `AssignJobScreen`), présentation pure. */
export function AssignView({ job, members, assigning = false, onBack, onAssign }: AssignViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [selected, setSelected] = useState<string | null>(null);
  const chosen = members.find((member) => member.id === selected);
  return (
    <Screen
      testID="affectation"
      footer={
        <Button
          label={t('agency:assign.submit')}
          size="lg"
          full
          disabled={!chosen}
          loading={assigning}
          onPress={() => chosen && onAssign(chosen)}
        />
      }
    >
      <TopBar title={t('agency:assign.title')} align="center" close onBack={onBack} />
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 14 }}>
        <Card
          padding={16}
          style={
            job.urgent
              ? {
                  borderColor: `${theme.colors.primary}40`,
                  backgroundColor: `${theme.colors.primary}0F`,
                }
              : undefined
          }
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            {job.urgent ? <Pill label={t('agency:board.urgent')} tone="danger" size="sm" /> : null}
            <Text variant="caption" tone="muted">
              {job.when}
            </Text>
          </View>
          <Text variant="section">{job.service}</Text>
          <Text variant="label" tone="muted">
            {job.client} · {job.zone}
          </Text>
          {job.estimate != null ? (
            <Text variant="bodyStrong" style={{ marginTop: 8 }}>
              {t('agency:assign.estimate', { amount: formatAmount(job.estimate) })}
            </Text>
          ) : null}
        </Card>
        <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 1 }}>
          {t('agency:assign.available')}
        </Text>
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {members
            .filter((member) => member.online !== false)
            .map((member) => {
              const active = member.id === selected;
              return (
                <Pressable
                  key={member.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={member.name}
                  onPress={() => setSelected(member.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 14,
                    borderRadius: 14,
                    borderWidth: 1.5,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                  }}
                >
                  <Avatar name={member.name} uri={member.photo} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text variant="labelStrong">{member.name}</Text>
                    <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                      {member.today != null
                        ? `${member.role} · ${t('agency:board.today', { count: member.today })}`
                        : member.role}
                    </Text>
                  </View>
                  <RadioMark selected={active} />
                </Pressable>
              );
            })}
        </View>
      </View>
    </Screen>
  );
}
