import { router, useLocalSearchParams } from 'expo-router';

import { ClientTrackingContainer } from '@/features/missions';

/** Suivi client : messagerie avec le technicien, devis et contrôle qualité. */
export function ClientTrackingRoute() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  return (
    <ClientTrackingContainer
      requestId={requestId}
      onBack={() => router.back()}
      onChat={(member, subject) =>
        router.push({ pathname: '/conversations/new', params: { member, subject } })
      }
      onOpenQuotes={(requestId) =>
        router.push({ pathname: '/quotes/[requestId]', params: { requestId } })
      }
      onCancel={(id) => router.push({ pathname: '/requests/[id]/cancel', params: { id } })}
      onOpenInvoice={(id) => router.push({ pathname: '/invoices/[id]', params: { id } })}
      onOpenQuality={(id, technicianId) =>
        router.push({ pathname: '/requests/[id]/quality', params: { id, technicianId } })
      }
    />
  );
}
