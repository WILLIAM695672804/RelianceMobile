import { useTranslation } from 'react-i18next';

import { useSession, type Role } from '@/core/session';
import { useTheme, type ColorScheme } from '@/core/theme';
import { useAccount, useLogout } from '@/features/auth';
import type { IconName } from '@/shared/ui';

import { missingFields } from '../model/missingFields';
import type { ProfileDestination } from '../model/profileDestinations';
import { AccountView, type AccountGroup } from '../ui/AccountView';

/** Icône de chaque destination, reprise du jeu des maquettes. */
const ICONS: Record<ProfileDestination, IconName> = {
  edit: 'user',
  password: 'lock',
  locations: 'pin',
  professional: 'badge',
  skills: 'wrench',
  zone: 'map',
  planning: 'calendar',
  requests: 'list',
  missions: 'list',
  kyc: 'file',
  agency: 'user',
  upgrade: 'arrowUp',
  invoices: 'file',
  appointments: 'calendar',
  wallet: 'wallet',
  reviews: 'star',
  notifications: 'bell',
  messages: 'chat',
  feed: 'list',
  disputes: 'shield',
  reputation: 'badge',
  setup: 'list',
  settings: 'shield',
  terms: 'file',
  privacy: 'shield',
};

/** Rubrique « Langue » : elle mène aux paramètres. */
const LANGUAGE = 'language';

type GroupKey = 'identity' | 'activity' | 'money' | 'community' | 'about';

/** Destinations du compte par groupe, selon le rôle. */
export function accountGroupsFor(role: Role): Record<GroupKey, ProfileDestination[]> {
  const tech = role === 'technicien';
  const client = role === 'client';
  return {
    identity: ['edit', 'password', 'locations', ...(tech ? (['kyc'] as const) : []), 'settings'],
    activity: tech
      ? [
          'setup',
          'professional',
          'agency',
          'skills',
          'zone',
          'planning',
          'missions',
          'appointments',
          'reviews',
          'reputation',
        ]
      : client
        ? ['requests', 'appointments', 'upgrade']
        : [],
    money: ['wallet', ...(tech || client ? (['invoices'] as const) : [])],
    community: [
      'notifications',
      'messages',
      'feed',
      ...(tech || client ? (['disputes'] as const) : []),
    ],
    about: ['terms', 'privacy'],
  };
}

export interface AccountContainerProps {
  appVersion: string;
  onOpen: (destination: ProfileDestination) => void;
  /** Bascule du thème sombre ; le choix est conservé par l'application. */
  onThemeChange: (scheme: ColorScheme) => void;
}

/** Onglet « Profil » des trois rôles, sur la session courante. */
export function AccountContainer({ appVersion, onOpen, onThemeChange }: AccountContainerProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const user = useSession((state) => state.user);
  const logout = useLogout();
  const account = useAccount();
  if (!user) return null;

  const plan = accountGroupsFor(user.role);
  const groups: AccountGroup[] = (Object.keys(plan) as GroupKey[])
    .filter((key) => plan[key].length > 0)
    .map((key) => ({
      title: t(`profile:accountTab.groups.${key}`),
      items: plan[key].map((destination) => ({
        key: destination,
        label: t(`profile:menu.${destination}`),
        icon: ICONS[destination],
        // Pastilles tirées du compte : rien n'est affirmé tant qu'il n'est pas chargé.
        badge:
          destination === 'settings' && account.data?.two_factor_enabled === false
            ? t('profile:accountTab.toEnable')
            : undefined,
        done: destination === 'kyc' && account.data?.verified === true,
      })),
    }));
  groups.splice(-1, 0, {
    title: t('profile:accountTab.groups.preferences'),
    items: [
      {
        key: LANGUAGE,
        label: t('profile:accountTab.language', {
          name: t(`profile:settings.languages.${i18n.resolvedLanguage ?? 'fr'}`),
        }),
        icon: 'sparkle',
      },
      {
        key: 'dark',
        label: t('profile:accountTab.darkMode'),
        icon: 'sun',
        toggle: theme.scheme === 'dark',
      },
    ],
  });

  const missing = account.data ? missingFields(account.data, user.role) : [];

  return (
    <AccountView
      notice={
        missing.length > 0
          ? {
              message: t('profile:accountTab.complete', {
                fields: missing.map((field) => t(`profile:accountTab.fields.${field}`)).join(', '),
              }),
              onPress: () => onOpen('edit'),
            }
          : undefined
      }
      name={user.name}
      photo={account.data?.avatar_url ?? user.avatarUrl}
      email={user.email}
      badges={[
        { label: t(`common:roles.${user.role}`), tone: 'primary', icon: 'user' },
        ...(user.emailVerified
          ? [
              {
                label: t('profile:accountTab.emailOk'),
                tone: 'success' as const,
                icon: 'check' as const,
              },
            ]
          : []),
      ]}
      groups={groups}
      version={appVersion}
      onItem={(key) => onOpen(key === LANGUAGE ? 'settings' : (key as ProfileDestination))}
      onToggle={(_key, dark) => onThemeChange(dark ? 'dark' : 'light')}
      onLogout={() => logout.mutate()}
    />
  );
}
