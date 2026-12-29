import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import type { UploadFile } from '@/core/api';
import { BRAND_ORANGE, useTheme } from '@/core/theme';
import {
  BackButton,
  Banner,
  Button,
  Card,
  Icon,
  Pill,
  Screen,
  Text,
  type IconName,
} from '@/shared/ui';

export type KycDocument = 'cni' | 'passport' | 'permit';

export interface KycDocumentOption {
  key: KycDocument;
  icon: IconName;
  /** Recto et verso, ou page unique. */
  sides: 1 | 2;
  recommended?: boolean;
}

export const KYC_DOCUMENTS: readonly KycDocumentOption[] = [
  { key: 'cni', icon: 'badge', sides: 2, recommended: true },
  { key: 'passport', icon: 'file', sides: 1 },
  { key: 'permit', icon: 'wallet', sides: 2 },
];

function StepHeader({
  step,
  count,
  label,
  onBack,
  dark = false,
}: {
  step: number;
  count: number;
  label: string;
  onBack: () => void;
  /** Teinte claire sur fond noir (prise de vue). */
  dark?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <BackButton onPress={onBack} />
        <Text
          variant="label"
          align="center"
          tone="muted"
          style={[{ flex: 1, marginRight: 44 }, dark ? { color: '#d6d5df' } : null]}
        >
          {label}
        </Text>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: count, now: step }}
        style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 8 }}
      >
        {Array.from({ length: count }, (_, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              height: 3,
              borderRadius: 2,
              backgroundColor: dark
                ? index < step
                  ? '#ffffff'
                  : 'rgba(255, 255, 255, 0.2)'
                : index < step
                  ? theme.colors.primary
                  : theme.colors.border,
            }}
          />
        ))}
      </View>
    </View>
  );
}

export interface KycStartViewProps {
  onSelect: (document: KycDocument) => void;
  onBack: () => void;
}

/** Choix de la pièce d'identité (maquette `KYCStartScreen`). */
export function KycStartView({ onSelect, onBack }: KycStartViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Screen testID="kyc-document">
      <StepHeader
        step={1}
        count={4}
        label={t('kyc:flow.step', { step: 1, count: 4 })}
        onBack={onBack}
      />
      <View style={{ paddingHorizontal: 24, paddingTop: 20, gap: 12 }}>
        <Text
          variant="headline"
          accessibilityRole="header"
          style={{ fontSize: 28, lineHeight: 32, marginTop: 8 }}
        >
          {t('kyc:flow.startTitle')}
        </Text>
        <Text variant="body" tone="muted">
          {t('kyc:flow.startHint')}
        </Text>
        <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 1, marginTop: 8 }}>
          {t('kyc:flow.chooseDocument')}
        </Text>
        {KYC_DOCUMENTS.map((document) => (
          <Card
            key={document.key}
            padding={16}
            onPress={() => onSelect(document.key)}
            accessibilityLabel={t(`kyc:flow.documents.${document.key}.label`)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: theme.tint.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={document.icon} size={22} tone="primary" />
              </View>
              <View style={{ flex: 1 }}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                >
                  <Text variant="bodyStrong">{t(`kyc:flow.documents.${document.key}.label`)}</Text>
                  {document.recommended ? (
                    <Pill label={t('kyc:flow.recommended')} tone="success" size="sm" />
                  ) : null}
                </View>
                <Text variant="caption" tone="muted">
                  {t(`kyc:flow.documents.${document.key}.sides`)}
                </Text>
              </View>
              <Icon name="chevronR" size={16} tone="muted" />
            </View>
          </Card>
        ))}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10,
            marginTop: 8,
            padding: 14,
            borderRadius: 14,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: theme.colors.border,
          }}
        >
          <Icon name="shield" size={16} tone="success" />
          <Text variant="caption" tone="muted" style={{ flex: 1 }}>
            {t('kyc:flow.privacy')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

/** Recto, verso, selfie, puis les justificatifs complémentaires exigés par le serveur. */
export type KycShot = 'front' | 'back' | 'selfie' | 'casier' | 'cert';

/** Provenance d'une pièce : appareil photo, galerie ou fichier (PDF, image). */
export type KycSource = 'camera' | 'library' | 'file';

export interface KycCaptureViewProps {
  shot: KycShot;
  /** Étape du parcours (2 pour le document, 3 pour le selfie). */
  step: number;
  photo: UploadFile | null;
  /** Aperçu en direct, affiché dans le cadre tant qu'aucune photo n'est prise. */
  camera?: ReactNode;
  /** Prise de vue en cours, ou appareil photo en démarrage. */
  capturing?: boolean;
  /** Envoi de la prise de vue retenue en cours. */
  submitting?: boolean;
  /** Motif de refus du dernier fichier choisi, déjà traduit. */
  error?: string | null;
  /** Autorisation refusée : ouverture des réglages. */
  onOpenSettings?: () => void;
  /** Le sélecteur de fichiers est disponible sur cette version. */
  canPickFile?: boolean;
  onCapture: (source: KycSource) => Promise<UploadFile | null>;
  onPhoto: (file: UploadFile | null) => void;
  onNext: () => void;
  onBack: () => void;
}

const CAMERA = '#0e0e12';

/** Prise de vue du document ou du selfie, sur fond noir, aperçu en direct dans le cadre. */
export function KycCaptureView({
  shot,
  step,
  photo,
  camera = null,
  capturing = false,
  submitting = false,
  error = null,
  onOpenSettings,
  canPickFile = false,
  onCapture,
  onPhoto,
  onNext,
  onBack,
}: KycCaptureViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const selfie = shot === 'selfie';
  const isPdf = photo?.type === 'application/pdf';
  const pick = (source: KycSource) => void onCapture(source).then((file) => file && onPhoto(file));

  return (
    <Screen testID="kyc-capture" backgroundColor={CAMERA} lightStatusBar>
      <StepHeader
        dark
        step={step}
        count={4}
        label={t('kyc:flow.captureStep', { step, count: 4, shot: t(`kyc:flow.shots.${shot}`) })}
        onBack={onBack}
      />
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingVertical: 24,
          gap: 14,
        }}
      >
        <View
          style={{
            width: selfie ? 240 : '100%',
            maxWidth: 340,
            height: selfie ? 310 : 200,
            borderRadius: selfie ? 120 : 14,
            borderWidth: 3,
            borderStyle: selfie && !photo ? 'dashed' : 'solid',
            borderColor: photo ? theme.colors.success : '#ffffff',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {photo && isPdf ? (
            <View style={{ alignItems: 'center', gap: 10, padding: 16 }}>
              <Icon name="file" size={52} color="#ffffff" />
              <Text
                variant="labelStrong"
                align="center"
                numberOfLines={2}
                style={{ color: '#ffffff' }}
              >
                {photo.name}
              </Text>
            </View>
          ) : photo ? (
            <Image
              source={{ uri: photo.uri }}
              accessibilityLabel={t('kyc:flow.preview')}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <>
              {camera && !capturing ? null : (
                <Icon
                  name={selfie ? 'user' : 'badge'}
                  size={64}
                  color="rgba(255, 255, 255, 0.35)"
                />
              )}
              {camera}
              {camera ? <FrameMask radius={selfie ? 120 : 14} /> : null}
              {selfie ? null : <FrameCorners />}
            </>
          )}
        </View>
        <Text
          variant="section"
          align="center"
          accessibilityRole="header"
          style={{ color: '#ffffff', marginTop: 10 }}
        >
          {t(
            photo
              ? `kyc:flow.captured.${selfie ? 'selfie' : 'document'}`
              : `kyc:flow.instructions.${shot}`,
          )}
        </Text>
        <Text
          variant="label"
          align="center"
          style={{ fontFamily: theme.fontFamily.body, maxWidth: 300, color: '#d6d5df' }}
        >
          {t(selfie ? 'kyc:flow.selfieTip' : 'kyc:flow.documentTip')}
        </Text>
        {error ? <Banner tone="danger" message={error} onPress={onOpenSettings} /> : null}
      </View>
      {photo ? (
        <View style={{ gap: 8, paddingHorizontal: 24 }}>
          <Button
            label={t('kyc:flow.useShot')}
            iconRight="arrowR"
            size="lg"
            full
            loading={submitting}
            onPress={onNext}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting }}
            disabled={submitting}
            onPress={() => onPhoto(null)}
            style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text variant="bodyStrong" style={{ color: '#ffffff', opacity: submitting ? 0.4 : 1 }}>
              {t('kyc:flow.retake')}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 32,
          }}
        >
          {/* Le selfie se prend sur le vif : ni galerie ni fichier. */}
          {selfie ? (
            <View style={{ width: 72 }} />
          ) : (
            <SourceButton
              icon="image"
              label={t('kyc:flow.fromLibrary')}
              onPress={() => pick('library')}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(selfie ? 'kyc:flow.takeSelfie' : 'kyc:flow.takePhoto')}
            accessibilityState={{ disabled: capturing, busy: capturing }}
            disabled={capturing}
            onPress={() => pick('camera')}
            style={({ pressed }) => ({
              width: 76,
              height: 76,
              borderRadius: 38,
              borderWidth: 9,
              borderColor: '#ffffff',
              backgroundColor: '#c2410c',
              opacity: capturing ? 0.4 : pressed ? 0.8 : 1,
            })}
          />
          {selfie || !canPickFile ? (
            <View style={{ width: 72 }} />
          ) : (
            <SourceButton icon="file" label={t('kyc:flow.fromFile')} onPress={() => pick('file')} />
          )}
        </View>
      )}
    </Screen>
  );
}

function SourceButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 72,
        alignItems: 'center',
        gap: 6,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: 'rgba(255, 255, 255, 0.14)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={22} color="#ffffff" />
      </View>
      <Text variant="caption" align="center" style={{ color: '#ffffff' }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Android n'arrondit pas l'aperçu natif : une bordure de la couleur du fond en recouvre les angles. */
function FrameMask({ radius }: { radius: number }) {
  const width = 90;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -width,
        right: -width,
        bottom: -width,
        left: -width,
        borderWidth: width,
        borderRadius: radius + width,
        borderColor: CAMERA,
      }}
    />
  );
}

/** Équerres orange du cadre de prise de vue. */
function FrameCorners() {
  const corner = {
    position: 'absolute' as const,
    width: 22,
    height: 22,
    borderColor: BRAND_ORANGE,
  };
  return (
    <>
      <View style={[corner, { top: 6, left: 6, borderTopWidth: 3, borderLeftWidth: 3 }]} />
      <View style={[corner, { top: 6, right: 6, borderTopWidth: 3, borderRightWidth: 3 }]} />
      <View style={[corner, { bottom: 6, left: 6, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
      <View style={[corner, { bottom: 6, right: 6, borderBottomWidth: 3, borderRightWidth: 3 }]} />
    </>
  );
}

export interface KycStatusViewProps {
  status: 'pending' | 'incomplete' | 'approved' | 'rejected';
  /** Étapes de l'examen (en cours) ou motifs du refus. */
  items: readonly {
    label: string;
    detail: string;
    state?: 'done' | 'active' | 'todo';
    icon?: IconName;
  }[];
  onBack?: () => void;
  onContinue: () => void;
  onSupport?: () => void;
}

/** Vérification en cours ou refusée (maquettes `KYCPendingScreen`, `KYCRejectedScreen`). */
export function KycStatusView({
  status,
  items,
  onBack,
  onContinue,
  onSupport,
}: KycStatusViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const rejected = status === 'rejected';
  const approved = status === 'approved';

  return (
    <Screen
      testID={`kyc-${status}`}
      footer={
        <View style={{ gap: 8 }}>
          <Button
            label={t(
              rejected
                ? 'kyc:flow.resubmit'
                : approved
                  ? 'kyc:flow.finish'
                  : status === 'incomplete'
                    ? 'kyc:flow.complete'
                    : 'kyc:flow.continueLimited',
            )}
            variant={rejected || status === 'incomplete' ? 'primary' : 'dark'}
            size="lg"
            full
            onPress={onContinue}
          />
          {rejected && onSupport ? (
            <Button label={t('kyc:flow.support')} variant="ghost" full onPress={onSupport} />
          ) : null}
        </View>
      }
    >
      {onBack ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <BackButton onPress={onBack} />
        </View>
      ) : null}
      <View style={{ alignItems: 'center', paddingHorizontal: 24, paddingTop: 40, gap: 14 }}>
        <View
          style={{
            width: rejected ? 120 : 176,
            height: rejected ? 120 : 176,
            borderRadius: 88,
            backgroundColor: theme.tint.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {rejected ? null : (
            <View
              style={{
                position: 'absolute',
                width: 128,
                height: 128,
                borderRadius: 64,
                backgroundColor: theme.tint.primary,
              }}
            />
          )}
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: theme.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon
              name={rejected ? 'close' : approved ? 'check' : 'clock'}
              size={36}
              tone="onPrimary"
            />
          </View>
        </View>
        {rejected ? null : (
          <Pill
            label={t(
              approved
                ? 'kyc:statuses.approved'
                : status === 'incomplete'
                  ? 'kyc:statuses.missing'
                  : 'kyc:flow.underReview',
            )}
            tone={approved ? 'success' : 'warning'}
            size="sm"
            icon={approved ? 'check' : 'clock'}
          />
        )}
        <Text
          variant="headline"
          align="center"
          accessibilityRole="header"
          style={{ fontSize: 26, lineHeight: 30 }}
        >
          {t(`kyc:flow.${status}Title`)}
        </Text>
        <Text
          variant="label"
          tone="muted"
          align="center"
          style={{ fontFamily: theme.fontFamily.body, maxWidth: 300 }}
        >
          {t(`kyc:flow.${status}Body`)}
        </Text>
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
        {rejected ? (
          <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 1, marginBottom: 8 }}>
            {t('kyc:flow.reasons')}
          </Text>
        ) : null}
        <StatusList framed={rejected}>
          {items.map((item, index) => (
            <View
              key={item.label}
              accessible
              accessibilityLabel={`${item.label}. ${item.detail}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: rejected ? 14 : 8,
                borderTopWidth: index === 0 || !rejected ? 0 : 1,
                borderTopColor: theme.colors.divider,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: rejected
                    ? theme.tint.danger
                    : item.state === 'done'
                      ? theme.colors.success
                      : item.state === 'active'
                        ? theme.colors.primary
                        : 'transparent',
                  borderWidth: !rejected && item.state === 'todo' ? 2 : 0,
                  borderColor: theme.colors.border,
                }}
              >
                {rejected ? (
                  <Icon name={item.icon ?? 'info'} size={14} tone="primary" />
                ) : item.state === 'done' ? (
                  <Icon name="check" size={14} color={theme.colors.background} />
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  variant="labelStrong"
                  tone={!rejected && item.state === 'todo' ? 'muted' : 'default'}
                >
                  {item.label}
                </Text>
                <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
                  {item.detail}
                </Text>
              </View>
            </View>
          ))}
        </StatusList>
      </View>
    </Screen>
  );
}

/** Motifs de refus encadrés ; étapes de l'examen posées à même le fond. */
function StatusList({ framed, children }: { framed: boolean; children: ReactNode }) {
  return framed ? <Card padding={0}>{children}</Card> : <View>{children}</View>;
}
