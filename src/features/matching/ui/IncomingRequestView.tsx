import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { formatAmount } from '@/shared/format';
import {
  Amount,
  Avatar,
  Banner,
  Button,
  Card,
  DetailHeader,
  GeoMap,
  Icon,
  Pill,
  Screen,
  SectionLabel,
  Text,
  type GeoPoint,
} from '@/shared/ui';

export interface IncomingRequestDetail {
  id: string;
  title: string;
  category: string | null;
  description: string | null;
  clientName: string | null;
  clientPhoto?: string | null;
  /** Message joint par le client à sa proposition. */
  message: string | null;
  price: number;
  /** Transport garanti dès l'acceptation. */
  travelFee?: number | null;
  /** Adresse complète, telle que transmise par le client. */
  place: string | null;
  coordinates: GeoPoint | null;
  /** Éloignement de la zone d'intervention, déjà formulé. */
  distance: string | null;
  /** Réception de la demande, déjà formulée. */
  receivedAt: string | null;
  /** Délai restant, déjà formulé (« 2 h 15 »). */
  expiresIn: string | null;
  /** Adresses complètes des photos. */
  photos: readonly string[];
}

export interface IncomingRequestViewProps {
  request: IncomingRequestDetail;
  responding?: 'accept' | 'refuse' | null;
  onAccept: () => void;
  onRefuse: () => void;
  /** Itinéraire vers le lieu d'intervention. */
  onDirections?: () => void;
  onBack: () => void;
}

/** Demande reçue par le technicien : tout ce qu'il faut savoir avant d'accepter ou de refuser. */
export function IncomingRequestView({
  request,
  responding = null,
  onAccept,
  onRefuse,
  onDirections,
  onBack,
}: IncomingRequestViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [zoomed, setZoomed] = useState<string | null>(null);

  return (
    <Screen
      testID="demande-recue"
      footer={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button
              label={t('matching:radar.refuse')}
              variant="ghost"
              size="lg"
              full
              loading={responding === 'refuse'}
              disabled={responding !== null}
              onPress={onRefuse}
            />
          </View>
          <View style={{ flex: 2 }}>
            <Button
              label={t('matching:radar.accept')}
              icon="check"
              size="lg"
              full
              loading={responding === 'accept'}
              disabled={responding !== null}
              onPress={onAccept}
            />
          </View>
        </View>
      }
    >
      <DetailHeader
        eyebrow={request.category ?? t('matching:radar.match')}
        title={t('matching:incoming.title')}
        onBack={onBack}
      />
      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 14 }}>
        {request.expiresIn ? (
          <Banner
            tone="warning"
            icon="clock"
            message={t('matching:radar.expires', { delay: request.expiresIn })}
          />
        ) : null}

        <Card padding={18}>
          <Text variant="title" accessibilityRole="header">
            {request.title}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: 12,
            }}
          >
            <Amount value={request.price} variant="headline" tone="primary" />
            {request.distance ? (
              <Pill label={request.distance} icon="pin" size="sm" tone="neutral" />
            ) : null}
          </View>
          {request.travelFee ? (
            <Text variant="label" style={{ marginTop: 10 }}>
              {t('matching:travel.technician', { amount: formatAmount(request.travelFee) })}
            </Text>
          ) : null}
          <Text variant="caption" tone="muted" style={{ marginTop: 8 }}>
            {t('matching:travel.quoteFirst')}
          </Text>
        </Card>

        {request.clientName ? (
          <Card padding={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={request.clientName} uri={request.clientPhoto} size={40} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {request.clientName}
                </Text>
                {request.receivedAt ? (
                  <Text variant="caption" tone="muted">
                    {t('matching:incoming.receivedAt', { date: request.receivedAt })}
                  </Text>
                ) : null}
              </View>
            </View>
            {request.message ? (
              <Text variant="body" style={{ marginTop: 12 }}>
                « {request.message} »
              </Text>
            ) : null}
          </Card>
        ) : null}

        <View>
          <SectionLabel label={t('matching:incoming.problem')} />
          <Card padding={14}>
            <Text variant="body" tone={request.description ? 'default' : 'muted'}>
              {request.description ?? t('matching:incoming.noDescription')}
            </Text>
          </Card>
        </View>

        {request.photos.length > 0 ? (
          <View>
            <SectionLabel label={t('matching:incoming.photos', { count: request.photos.length })} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {request.photos.map((uri, index) => (
                <Pressable
                  key={uri}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={t('matching:incoming.openPhoto', { number: index + 1 })}
                  onPress={() => setZoomed(uri)}
                >
                  <Image
                    source={{ uri }}
                    style={{
                      width: 132,
                      height: 132,
                      borderRadius: 14,
                      backgroundColor: theme.colors.surfaceHigh,
                    }}
                  />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View>
          <SectionLabel label={t('matching:incoming.place')} />
          <Card padding={0}>
            {request.coordinates ? (
              <View
                style={{
                  height: 170,
                  overflow: 'hidden',
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                }}
              >
                <GeoMap compact you={request.coordinates} />
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
              <Icon name="pin" size={18} tone="primary" />
              <Text variant="label" style={{ flex: 1 }}>
                {request.place ?? t('matching:incoming.noPlace')}
              </Text>
              {onDirections ? (
                <Button
                  label={t('matching:incoming.directions')}
                  variant="soft"
                  size="sm"
                  onPress={onDirections}
                />
              ) : null}
            </View>
          </Card>
        </View>
      </View>

      <Modal
        visible={zoomed !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomed(null)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('matching:incoming.closePhoto')}
          onPress={() => setZoomed(null)}
          style={{ flex: 1, backgroundColor: 'rgba(14, 14, 18, 0.95)', justifyContent: 'center' }}
        >
          {zoomed ? (
            <Image
              source={{ uri: zoomed }}
              resizeMode="contain"
              style={{ width: '100%', height: '80%' }}
            />
          ) : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}
