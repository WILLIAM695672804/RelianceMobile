import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { UploadFile } from '@/core/api';
import { describeError, normalizeError } from '@/core/errors';
import { useSkillCatalog, type Skill } from '@/features/profile';
import {
  geocodeAddress,
  locateDevice,
  openAppSettings,
  type Coordinates,
  type Place,
} from '@/shared/location';
import { pickImage } from '@/shared/media';
import { QueryGate, useToast } from '@/shared/ui';

import { useCreateRequest } from '../hooks/useRequests';
import type { ServiceCategory } from '../model/categories';
import { domainForCategory, iconForCategory } from '../model/categoryIcons';
import { mapRequestFieldErrors, toCreateRequestPayload } from '../schemas/requestSchemas';
import { NewRequestView, type NewRequestValues, type RequestPlace } from '../ui/NewRequestView';
import { UploadProgressView } from '../ui/UploadProgressView';

/**
 * Tuiles du premier pas : le serveur attend une compétence (`category_slug` ∈ `skills.slug`).
 * Un domaine transmis par l'accueil restreint le choix à ses compétences ; un domaine inconnu
 * est ignoré.
 */
export function skillTiles(skills: readonly Skill[], domain?: string | null): ServiceCategory[] {
  const inDomain = domain ? skills.filter((skill) => skill.category === domain) : [];
  const shown = inDomain.length > 0 ? inDomain : skills;
  return shown.map((skill) => ({
    slug: skill.slug,
    label: skill.name,
    icon: iconForCategory(skill.category ?? ''),
    domain: domainForCategory(skill.category),
  }));
}

/** Libellé d'une position : adresse connue, sinon repli ; ville ou coordonnées en détail. */
export function toRequestPlace(place: Place, unnamed: string): RequestPlace {
  return {
    label: place.label ?? unnamed,
    detail: place.city ?? `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`,
    coordinates: { latitude: place.latitude, longitude: place.longitude },
  };
}

export interface NewRequestContainerProps {
  /** Domaine choisi sur l'accueil (nom de catégorie du catalogue). */
  domain?: string | null;
  onCreated: (requestId: string) => void;
  onBack: () => void;
}

/** Nouvelle demande : catalogue réel, position de l'appareil, photos, envoi multipart. */
export function NewRequestContainer({ domain, onCreated, onBack }: NewRequestContainerProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const catalog = useSkillCatalog();
  const create = useCreateRequest();
  const [place, setPlace] = useState<Place | null>(null);
  const [picked, setPicked] = useState(false);
  const [locating, setLocating] = useState(false);
  const [placeIssue, setPlaceIssue] = useState<'denied' | 'unavailable' | 'notFound' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  /** Part transmise ; `null` tant que l'appareil n'a rien mesuré. */
  const [progress, setProgress] = useState<number | null>(null);
  const upload = useRef<AbortController | null>(null);

  const locate = async () => {
    setLocating(true);
    setPlaceIssue(null);
    const result = await locateDevice();
    setLocating(false);
    if (result.status === 'located') {
      setPlace(result.place);
      setPicked(false);
    } else setPlaceIssue(result.status);
  };

  const searchPlace = async (address: string): Promise<boolean> => {
    setPlaceIssue(null);
    const found = await geocodeAddress(address);
    if (found) {
      setPlace(found);
      setPicked(false);
      return true;
    }
    // Repère déjà posé : l'adresse, même inconnue du géocodeur, le décrit utilement.
    if (picked && place) {
      setPlace({ ...place, label: address.trim() });
      return true;
    }
    setPlaceIssue('notFound');
    return false;
  };

  /** Repère posé sur la carte : seul recours sans autorisation, exigée aussi par le géocodeur. */
  const pickPlace = (point: Coordinates, address: string) => {
    setPlace({ ...point, label: address.trim() || null, city: null });
    setPicked(true);
    setPlaceIssue(null);
  };

  const placeError =
    placeIssue === 'denied'
      ? t('requests:form.permissionDenied.location')
      : placeIssue === 'unavailable'
        ? t('requests:form.positionUnavailable')
        : placeIssue === 'notFound'
          ? t('requests:form.addressNotFound')
          : null;

  const pickPhoto = async (source: 'library' | 'camera'): Promise<UploadFile | null> => {
    const picked = await pickImage(source, { quality: 0.7 });
    if (picked.status === 'denied') {
      toast.show({ kind: 'warning', title: t(`requests:form.permissionDenied.${source}`) });
    }
    return picked.status === 'picked' ? picked.file : null;
  };

  const submit = async (values: NewRequestValues) => {
    if (!place) return;
    setFormError(null);
    setProgress(null);
    const controller = new AbortController();
    upload.current = controller;
    try {
      const created = await create.mutateAsync({
        payload: toCreateRequestPayload({ ...values, place }),
        signal: controller.signal,
        onProgress: values.photos.length > 0 ? setProgress : undefined,
      });
      onCreated(created.id);
    } catch (error) {
      // Renoncement volontaire : le formulaire réapparaît tel quel, sans message d'erreur.
      if (controller.signal.aborted) return;
      const appError = normalizeError(error);
      const fieldMessages = Object.values(mapRequestFieldErrors(appError.fieldErrors));
      setFormError(
        fieldMessages.length > 0
          ? fieldMessages.join('\n')
          : appError.kind === 'validation'
            ? describeError(appError, t)
            : t('requests:form.sendFailed'),
      );
    }
  };

  return (
    <QueryGate queries={[catalog]}>
      {() => {
        const categories = skillTiles(catalog.data ?? [], domain);
        return (
          <View style={{ flex: 1 }}>
            <NewRequestView
              categories={categories}
              initialCategory={categories.length === 1 ? categories[0]!.slug : undefined}
              place={
                place
                  ? {
                      ...toRequestPlace(
                        place,
                        t(picked ? 'requests:form.pickedPlace' : 'requests:form.unnamedPlace'),
                      ),
                      picked,
                    }
                  : null
              }
              locating={locating}
              submitting={create.isPending}
              formError={formError}
              onLocate={() => void locate()}
              onPickPlace={pickPlace}
              onSearchPlace={searchPlace}
              placeError={placeError}
              onOpenSettings={placeIssue === 'denied' ? openAppSettings : undefined}
              onPickPhoto={pickPhoto}
              onSubmit={(values) => void submit(values)}
              onBack={onBack}
            />
            {create.isPending && progress != null ? (
              <UploadProgressView progress={progress} onCancel={() => upload.current?.abort()} />
            ) : null}
          </View>
        );
      }}
    </QueryGate>
  );
}
