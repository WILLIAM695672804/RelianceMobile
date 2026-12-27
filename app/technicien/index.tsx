import { router } from 'expo-router';

import { TechHomeContainer } from '@/features/missions';

export default function TechHomeRoute() {
  return (
    <TechHomeContainer
      onNotifications={() => router.push('/notifications')}
      onOpenMission={() => router.push('/technicien/mission')}
      onOpenRequest={(id) => router.push({ pathname: '/proposals/[id]', params: { id } })}
      onPlanning={() => router.push('/planning')}
      onRadar={() => router.push('/technicien/radar')}
    />
  );
}
