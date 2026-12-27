import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { Avatar, Card, GeoMap, Icon, PhaseBar, Text, type GeoPoint } from '@/shared/ui';

export interface MissionTrackerCardProps {
  /** Interlocuteur : technicien pour le client, client pour le technicien. */
  person: string;
  photo?: string | null;
  title: string;
  /** Étape courante (« En route »). */
  status: string;
  /** Précision : arrivée estimée ou distance. */
  detail?: string | null;
  step: number;
  stepCount: number;
  technicianAt?: GeoPoint | null;
  destination?: GeoPoint | null;
  route?: readonly GeoPoint[];
  onOpen: () => void;
  onChat?: () => void;
}

/** Suivi miniature d'une intervention sur l'accueil : carte, étape et accès à l'écran complet. */
export function MissionTrackerCard(props: MissionTrackerCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Card padding={0} style={{ overflow: 'hidden' }}>
      <Pressable
        testID="suivi-miniature"
        accessibilityRole="button"
        accessibilityLabel={t('missions:tracker.open', {
          title: props.title,
          status: props.status,
        })}
        onPress={props.onOpen}
      >
        {props.destination ? (
          <View pointerEvents="none" style={{ height: 130 }}>
            <GeoMap
              compact
              pins={
                props.technicianAt
                  ? [{ id: 'tech', label: t('missions:tracker.technician'), ...props.technicianAt }]
                  : []
              }
              you={props.destination}
              route={props.route}
              padding={{ top: 24, bottom: 24, left: 36, right: 36 }}
            />
          </View>
        ) : null}
        <View style={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={props.person} uri={props.photo} size={40} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="labelStrong" numberOfLines={1}>
                {props.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {props.person}
              </Text>
            </View>
            {props.onChat ? <View style={{ width: 44 }} /> : null}
            <Icon name="chevronR" size={16} tone="muted" />
          </View>
          <PhaseBar phase={props.step} count={props.stepCount} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <Text variant="labelStrong" tone="primary">
              {props.status}
            </Text>
            {props.detail ? (
              <Text variant="caption" tone="muted" style={{ flexShrink: 1 }} numberOfLines={1}>
                {props.detail}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
      {props.onChat ? (
        // Hors de la zone de la carte : un bouton imbriqué serait inaccessible aux lecteurs d'écran.
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('missions:track.chat', { name: props.person })}
          onPress={props.onChat}
          hitSlop={4}
          style={{
            position: 'absolute',
            right: 40,
            top: (props.destination ? 130 : 0) + 14,
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: theme.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="chat" size={18} tone="onPrimary" />
        </Pressable>
      ) : null}
    </Card>
  );
}
