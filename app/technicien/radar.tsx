import { router } from 'expo-router';

import { RadarContainer } from '@/features/matching';

export default function RadarRoute() {
  return (
    <RadarContainer
      onBack={() => router.back()}
      onOpen={(id) => router.push({ pathname: '/proposals/[id]', params: { id } })}
      onAccepted={() => router.replace('/technicien/mission')}
    />
  );
}
