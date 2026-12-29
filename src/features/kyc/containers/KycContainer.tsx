import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { UploadFile } from '@/core/api';
import { describeError, normalizeError } from '@/core/errors';
import { openAppSettings } from '@/shared/location';
import { reportError } from '@/core/monitoring';
import {
  canPickDocument,
  canUseLiveCamera,
  LiveCamera,
  pickDocument,
  pickImage,
  type LiveCameraHandle,
  type LiveCameraState,
  type PickImageResult,
} from '@/shared/media';
import { QueryGate, useToast } from '@/shared/ui';

import { useKycDocuments, useUploadKycDocument } from '../hooks/useKyc';
import { refusalOf } from '../model/documentRules';
import { buildKycOverview, type KycItem } from '../model/kycOverview';
import type { KycDocumentType } from '../schemas/kycSchemas';
import {
  KYC_DOCUMENTS,
  KycCaptureView,
  KycStartView,
  KycStatusView,
  type KycDocument,
  type KycShot,
  type KycSource,
} from '../ui/KycViews';

type Phase = 'status' | 'start' | KycShot;

/** Type de justificatif déposé pour chaque prise de vue (recto et verso : pièce d'identité). */
const SHOT_TYPE: Record<KycShot, KycDocumentType> = {
  front: 'cni',
  back: 'cni',
  selfie: 'photo',
  casier: 'casier',
  cert: 'cert',
};

const SHOT_STEP: Record<KycShot, number> = { front: 2, back: 2, selfie: 3, casier: 4, cert: 4 };

const needs = (item: KycItem | undefined) =>
  item === undefined || item.status === 'missing' || item.status === 'rejected';

/**
 * Prises de vue restant à faire, dans l'ordre du parcours : pièce d'identité (recto, puis
 * verso si le document en a deux), selfie, puis justificatifs complémentaires.
 */
export function remainingShots(items: readonly KycItem[], sides: 1 | 2): KycShot[] {
  const byType = new Map(items.map((item) => [item.type, item]));
  const shots: KycShot[] = [];
  if (needs(byType.get('cni')))
    shots.push(...(sides === 2 ? (['front', 'back'] as const) : (['front'] as const)));
  if (needs(byType.get('photo'))) shots.push('selfie');
  if (needs(byType.get('casier'))) shots.push('casier');
  if (needs(byType.get('cert'))) shots.push('cert');
  return shots;
}

export interface KycContainerProps {
  onBack: () => void;
  /** Plus rien à fournir : installation du technicien, ou retour s'il est déjà installé. */
  onDone: () => void;
}

/** Vérification d'identité : choix du document, prises de vue déposées une à une, suivi. */
export function KycContainer({ onBack, onDone }: KycContainerProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const documents = useKycDocuments();
  const upload = useUploadKycDocument();
  const [phase, setPhase] = useState<Phase | null>(null);
  const [queue, setQueue] = useState<KycShot[]>([]);
  const [refusal, setRefusal] = useState<'denied' | 'failed' | 'tooLarge' | 'unsupported' | null>(
    null,
  );
  const [photo, setPhoto] = useState<UploadFile | null>(null);
  const [capturing, setCapturing] = useState(false);
  const camera = useRef<LiveCameraHandle>(null);
  const [cameraState, setCameraState] = useState<LiveCameraState>('starting');
  // En panne, l'appareil photo du système prend le relais.
  const live = canUseLiveCamera() && cameraState !== 'failed';

  const items = documents.data ? buildKycOverview(documents.data) : [];
  const incomplete = remainingShots(items, 2).length > 0;
  const current: Phase =
    phase ?? (incomplete && items.every((item) => item.status === 'missing') ? 'start' : 'status');

  const beginShots = (shots: KycShot[]) => {
    setQueue(shots);
    setPhoto(null);
    setPhase(shots[0] ?? 'status');
  };

  const begin = (document: KycDocument) =>
    beginShots(
      remainingShots(items, KYC_DOCUMENTS.find((option) => option.key === document)?.sides ?? 2),
    );

  /** Le choix du document ne se pose que si la pièce d'identité est à refaire. */
  const resume = () => {
    const shots = remainingShots(items, 2);
    if (shots.includes('front')) setPhase('start');
    else beginShots(shots);
  };

  const pick = async (source: KycSource): Promise<PickImageResult> => {
    if (source === 'file') return pickDocument();
    if (source === 'camera' && live) {
      if (cameraState === 'denied' || !camera.current) return { status: 'denied' };
      return { status: 'picked', file: await camera.current.take() };
    }
    return pickImage(source, { quality: 0.7, frontCamera: current === 'selfie' });
  };

  const capture = async (source: KycSource): Promise<UploadFile | null> => {
    setRefusal(null);
    setCapturing(true);
    try {
      const picked = await pick(source);
      if (picked.status === 'canceled') return null;
      const reason =
        picked.status === 'denied' ? 'denied' : refusalOf(picked.file, picked.size ?? null);
      setRefusal(reason);
      return picked.status === 'picked' && !reason ? picked.file : null;
    } catch (error) {
      // Jamais d'appui sans effet : l'échec se dit, et le bouton se libère.
      reportError(error);
      setRefusal('failed');
      return null;
    } finally {
      setCapturing(false);
    }
  };

  const next = async (shot: KycShot) => {
    if (!photo) return;
    try {
      await upload.mutateAsync({ type: SHOT_TYPE[shot], file: photo });
      const rest = queue.slice(queue.indexOf(shot) + 1);
      setPhoto(null);
      setPhase(rest[0] ?? 'status');
    } catch (error) {
      const appError = normalizeError(error);
      toast.show({
        kind: 'error',
        title: appError.fieldErrors.document?.[0] ?? describeError(appError, t),
      });
    }
  };

  return (
    <QueryGate queries={[documents]}>
      {() => {
        if (current === 'start') {
          return <KycStartView onSelect={begin} onBack={onBack} />;
        }
        if (current === 'status') {
          const rejected = items.some((item) => item.status === 'rejected');
          const approved = items.every((item) => item.status === 'approved');
          const status = rejected
            ? 'rejected'
            : approved
              ? 'approved'
              : incomplete
                ? 'incomplete'
                : 'pending';
          return (
            <KycStatusView
              status={status}
              // Un refus ne présente que les pièces à refaire, avec leur motif.
              items={(rejected ? items.filter(needs) : items).map((item) => ({
                label: t(`kyc:types.${item.type}`),
                detail: item.rejectionReason ?? t(`kyc:statuses.${item.status}`),
                state:
                  item.status === 'approved'
                    ? 'done'
                    : item.status === 'pending'
                      ? 'active'
                      : 'todo',
              }))}
              onBack={onBack}
              onContinue={incomplete ? resume : onDone}
            />
          );
        }
        const shot = current;
        return (
          <KycCaptureView
            shot={shot}
            step={SHOT_STEP[shot]}
            photo={photo}
            camera={
              live ? (
                <LiveCamera
                  key={shot}
                  ref={camera}
                  front={shot === 'selfie'}
                  onState={setCameraState}
                />
              ) : null
            }
            capturing={capturing || (live && cameraState === 'starting')}
            submitting={upload.isPending}
            error={
              refusal === 'denied' || (live && cameraState === 'denied')
                ? t('kyc:permissionDenied')
                : refusal
                  ? t(`kyc:flow.refused.${refusal}`)
                  : null
            }
            onOpenSettings={
              refusal === 'denied' || (live && cameraState === 'denied')
                ? openAppSettings
                : undefined
            }
            canPickFile={canPickDocument()}
            onCapture={capture}
            onPhoto={setPhoto}
            onNext={() => void next(shot)}
            onBack={() => {
              setPhoto(null);
              setRefusal(null);
              setPhase('status');
            }}
          />
        );
      }}
    </QueryGate>
  );
}
