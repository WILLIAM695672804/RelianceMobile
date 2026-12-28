import { useTranslation } from 'react-i18next';

import { useSession } from '@/core/session';
import { useTwoFactorSetupRequired } from '@/features/auth';
import { useTechnicianDirectory } from '@/features/directory';
import { ClientMissionTracker, useClientMission } from '@/features/missions';
import { useUnreadNotificationCount } from '@/features/notifications';
import { groupSkillsByCategory, useSkillCatalog } from '@/features/profile';
import {
  ClientHomeView,
  domainForCategory,
  iconForCategory,
  type ServiceCategory,
} from '@/features/requests';
import { Banner, QueryGate } from '@/shared/ui';

import { toTechSummary } from './techSummary';

export interface ClientHomeContainerProps {
  onNotifications: () => void;
  onNewRequest: (category?: string) => void;
  onAllCategories: () => void;
  onMap: () => void;
  onTech: (technicianId: string) => void;
  onAllTechs: () => void;
  /** Suivi (technicien attribué) ou détail (réponse attendue) de la demande. */
  onOpenRequest: (requestId: string, assigned: boolean) => void;
  onAllRequests: () => void;
  onChat: (technicianId: string, subject: string) => void;
  /** Activation de la 2FA, exigée avant tout paiement. */
  onSecurity: () => void;
}

/** Onglet « Accueil » du client. */
export function ClientHomeContainer(props: ClientHomeContainerProps) {
  const { t } = useTranslation();
  const name = useSession((state) => state.user?.name ?? '');
  const photo = useSession((state) => state.user?.avatarUrl);
  const catalog = useSkillCatalog();
  const directory = useTechnicianDirectory({});
  const mission = useClientMission();
  const setupRequired = useTwoFactorSetupRequired();
  const unread = useUnreadNotificationCount();

  return (
    <QueryGate queries={[mission]} withTabBar>
      {() => {
        const categories: ServiceCategory[] = groupSkillsByCategory(
          catalog.data ?? [],
          t('requests:form.otherCategory'),
        ).map((group) => ({
          slug: group.category,
          label: group.category,
          icon: iconForCategory(group.category),
          domain: domainForCategory(group.category),
        }));
        const current = mission.data;
        const technicians = directory.data?.technicians ?? [];
        const city = technicians.find((card) => card.location?.city)?.location?.city ?? '';
        return (
          <ClientHomeView
            firstName={name.split(' ')[0] ?? name}
            photo={photo}
            hasUnreadNotifications={(unread.data ?? 0) > 0}
            categories={categories}
            nearby={
              technicians.length > 0
                ? { count: directory.data?.total ?? technicians.length, area: city }
                : null
            }
            recommended={technicians.slice(0, 6).map(toTechSummary)}
            active={null}
            notice={
              setupRequired ? (
                <Banner
                  tone="warning"
                  icon="shield"
                  message={t('errors:twoFactorSetupRequired')}
                  onPress={props.onSecurity}
                />
              ) : null
            }
            tracker={
              current ? (
                <ClientMissionTracker
                  mission={current}
                  onOpen={() =>
                    props.onOpenRequest(current.request.id, current.request.status !== 'quoted')
                  }
                  onChat={(technicianId) => props.onChat(technicianId, current.request.title)}
                />
              ) : null
            }
            onAllRequests={props.onAllRequests}
            onNotifications={props.onNotifications}
            onNewRequest={() => props.onNewRequest()}
            onCategory={(slug) => props.onNewRequest(slug)}
            onAllCategories={props.onAllCategories}
            onMap={props.onMap}
            onTech={(tech) => props.onTech(tech.id)}
            onAllTechs={props.onAllTechs}
            onOpenActive={() => undefined}
            onChatActive={() => undefined}
          />
        );
      }}
    </QueryGate>
  );
}
