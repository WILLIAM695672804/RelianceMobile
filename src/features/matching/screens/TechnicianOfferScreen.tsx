import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useRequest } from '@/features/requests';
import { QueryGate, Screen, TopBar } from '@/shared/ui';

import { useTechnicianProfile } from '../hooks/useMatching';
import { OfferForm } from './OfferForm';
import { TechnicianProfileSummary } from './TechnicianProfileSummary';

/** Compétence demandée, à défaut la première ; un tarif nul n'est pas renseigné. */
function skillFor<T extends { name: string }>(
  skills: readonly T[],
  requested?: string | null,
): T | undefined {
  return skills.find((item) => item.name === requested) ?? skills[0];
}

export interface TechnicianOfferScreenProps {
  requestId: string;
  technicianId: string;
  /** Proposition envoyée : retour au détail de la demande. */
  onSent: () => void;
  /** Recharge, lorsque le solde ne couvre pas le transport. */
  onTopUp?: () => void;
  onBack?: () => void;
}

/** E12 — Détail d'un technicien proposé et envoi de la proposition. */
export function TechnicianOfferScreen({
  requestId,
  technicianId,
  onSent,
  onTopUp,
  onBack,
}: TechnicianOfferScreenProps) {
  const { t } = useTranslation();
  const profile = useTechnicianProfile(technicianId);
  const request = useRequest(requestId);

  return (
    <Screen testID="offre-technicien">
      <TopBar title={t('matching:offer.yourOffer')} onBack={onBack} />
      <QueryGate queries={[profile, request]}>
        {() => (
          <View style={{ paddingHorizontal: 20, gap: 16 }}>
            <TechnicianProfileSummary profile={profile.data!} />
            <OfferForm
              requestId={requestId}
              technicianId={technicianId}
              suggestedPrice={request.data!.analysis?.suggested_price ?? null}
              technicianRate={
                skillFor(profile.data!.skills, request.data!.category?.name)?.hourly_rate || null
              }
              travelFee={
                skillFor(profile.data!.skills, request.data!.category?.name)?.travel_fee || null
              }
              onTopUp={onTopUp}
              onSent={onSent}
            />
          </View>
        )}
      </QueryGate>
    </Screen>
  );
}
