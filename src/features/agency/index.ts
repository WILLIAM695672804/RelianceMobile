/**
 * Feature `agency` — espace agence (E07) : fiche et équipe.
 *
 * Dépend de l'API publique de `@/features/directory` (choix d'un technicien à rattacher).
 * @packageDocumentation
 */

export { agencyKeys } from './hooks/agencyKeys';
export {
  useAgency,
  useAgencyMembers,
  useCreateAgency,
  useInviteTechnician,
  useMyAgency,
  useRemoveAgencyMember,
  useUpdateAgency,
} from './hooks/useAgency';
export { agencyTranslations } from './i18n';
export { AgencyScreen, type AgencyScreenProps } from './screens/AgencyScreen';
export { TechnicianAgencyScreen } from './screens/TechnicianAgencyScreen';
export { AgencyTeamScreen, type AgencyTeamScreenProps } from './screens/AgencyTeamScreen';
export type {
  Agency,
  AgencyMember,
  AgencyMembership,
  AgencyPayload,
} from './schemas/agencySchemas';
export {
  AgencyDashboardView,
  AssignView,
  TeamView,
  type PendingJob,
  type TeamMember,
} from './ui/AgencyViews';
export {
  AgencyHomeContainer,
  MyTeamContainer,
  TeamContainer,
  type AgencyHomeContainerProps,
  type TeamContainerProps,
} from './containers/AgencyContainers';
