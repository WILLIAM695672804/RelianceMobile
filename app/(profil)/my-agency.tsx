import { router } from 'expo-router';

import { TechnicianAgencyScreen } from '@/features/agency';

export default function MyAgencyRoute() {
  return <TechnicianAgencyScreen onBack={() => router.back()} />;
}
