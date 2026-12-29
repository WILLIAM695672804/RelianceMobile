import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { AppErrorKind } from '@/core/errors';
import { useTheme } from '@/core/theme';
import { techFacts, type TechSummary } from '@/shared/model';
import { formatAmount, formatDistance, formatRating } from '@/shared/format';
import {
  Avatar,
  BackButton,
  BrandLoader,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  Pill,
  Screen,
  Text,
} from '@/shared/ui';

export interface MatchingViewProps {
  status: 'searching' | 'ready' | 'error';
  technicians: readonly TechSummary[];
  errorKind?: AppErrorKind;
  /** Proposition en cours d'envoi au technicien choisi. */
  choosingId?: string | null;
  onChoose: (tech: TechSummary) => void;
  onViewProfile: (tech: TechSummary) => void;
  onRetry: () => void;
  onClose: () => void;
}

/** Rapprochement : recherche animée puis techniciens proposés (maquette `MatchingScreen`). */
export function MatchingView(props: MatchingViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const format = { rating: formatRating, distance: formatDistance };

  return (
    <Screen testID="rapprochement" scroll={props.status === 'ready'}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <BackButton close onPress={props.onClose} label={t('matching:live.close')} />
      </View>
      {props.status === 'searching' ? (
        <Searching />
      ) : props.status === 'error' ? (
        <ErrorState kind={props.errorKind ?? 'unknown'} onRetry={props.onRetry} />
      ) : props.technicians.length === 0 ? (
        <EmptyState
          icon="search"
          tone="neutral"
          title={t('matching:live.emptyTitle')}
          message={t('matching:live.emptyBody')}
          actionLabel={t('matching:live.retry')}
          onAction={props.onRetry}
        />
      ) : (
        <View style={{ paddingHorizontal: 24, paddingTop: 12, gap: 10 }}>
          <View style={{ marginBottom: 10 }}>
            <Text
              variant="headline"
              accessibilityRole="header"
              style={{ fontSize: 26, lineHeight: 30 }}
            >
              {t('matching:live.found', { count: props.technicians.length })}
            </Text>
            <Text
              variant="label"
              tone="muted"
              style={{ marginTop: 4, fontFamily: theme.fontFamily.body }}
            >
              {t('matching:live.sorted')}
            </Text>
          </View>
          {props.technicians.map((tech, index) => {
            const top = index === 0;
            return (
              <Card
                key={tech.id}
                padding={14}
                style={top ? { borderColor: theme.colors.primary, borderWidth: 1.5 } : undefined}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View>
                    <Avatar name={tech.name} uri={tech.photo} color={tech.color} size={48} />
                    {top ? (
                      <View
                        style={{
                          position: 'absolute',
                          top: -4,
                          right: -6,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 6,
                          backgroundColor: theme.colors.primary,
                        }}
                      >
                        <Text
                          variant="caption"
                          style={{
                            color: theme.colors.onPrimary,
                            fontSize: 9,
                            lineHeight: 12,
                            fontFamily: theme.fontFamily.bodyBold,
                            letterSpacing: 0.5,
                          }}
                        >
                          {t('matching:live.top')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
                        {tech.name}
                      </Text>
                      {tech.verified ? <Icon name="check" size={12} tone="primary" /> : null}
                    </View>
                    <Text variant="caption" tone="muted" style={{ fontSize: 11, marginTop: 3 }}>
                      {techFacts(tech, format)}
                    </Text>
                    {tech.agency ? (
                      <View style={{ alignSelf: 'flex-start', maxWidth: '100%', marginTop: 6 }}>
                        <Pill
                          label={t('common:agencyMember', { name: tech.agency })}
                          size="sm"
                          icon="user"
                        />
                      </View>
                    ) : null}
                  </View>
                  {tech.price != null ? (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text
                        variant="bodyStrong"
                        style={{ fontFamily: theme.fontFamily.display, fontSize: 14 }}
                      >
                        {formatAmount(tech.price).replace(/\s?FCFA$/, '')}
                      </Text>
                      <Text variant="caption" tone="muted" style={{ fontSize: 10 }}>
                        {t('matching:live.diagnostic')}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {tech.travelFee ? (
                  <Text variant="caption" tone="muted" style={{ marginTop: 10 }}>
                    {t('matching:travel.client', { amount: formatAmount(tech.travelFee) })}
                  </Text>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={t('matching:live.viewProfile')}
                      variant="ghost"
                      size="sm"
                      full
                      onPress={() => props.onViewProfile(tech)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={t('matching:live.choose')}
                      size="sm"
                      full
                      loading={props.choosingId === tech.id}
                      disabled={props.choosingId != null && props.choosingId !== tech.id}
                      onPress={() => props.onChoose(tech)}
                      accessibilityLabel={`${t('matching:live.choose')} ${tech.name}`}
                    />
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

/** Recherche en cours : la clé du logo serre son écrou. */
function Searching() {
  const { t } = useTranslation();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}
    >
      <BrandLoader size={176} label={t('matching:live.searching')} />
      <Text
        variant="title"
        align="center"
        accessibilityRole="header"
        style={{ fontSize: 24, lineHeight: 30, marginTop: 20 }}
      >
        {t('matching:live.searching')}
      </Text>
      <Text
        variant="body"
        tone="muted"
        align="center"
        style={{ marginTop: 10, maxWidth: 280, fontSize: 14, lineHeight: 20 }}
      >
        {t('matching:live.searchingHint')}
      </Text>
    </View>
  );
}
