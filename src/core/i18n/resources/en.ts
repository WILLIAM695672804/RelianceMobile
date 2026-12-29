import type { fr } from './fr';

/** Ressources anglaises du socle ; la forme est imposée par les ressources françaises. */
export const en: typeof fr = {
  common: {
    paymentLock: { prompt: 'Confirm the payment', enableTwoFactor: 'Enable', topUp: 'Top up' },
    appName: 'Reliance',
    agencyMember: 'Member of {{name}}',
    actions: {
      retry: 'Retry',
      cancel: 'Cancel',
      confirm: 'Confirm',
      back: 'Back',
      logout: 'Sign out',
    },
    states: {
      loading: 'Loading…',
      empty: 'Nothing to display.',
    },
    offline: {
      banner: 'You are offline. Some features are limited.',
    },
    filters: {
      all: 'All',
    },
    toast: {
      close: 'Dismiss notification',
    },
    search: {
      clear: 'Clear search',
    },
    field: {
      showPassword: 'Show password',
      hidePassword: 'Hide password',
    },
    session: {
      expired: 'Your session has expired. Please sign in again.',
      checkConnection: 'Check your connection.',
      webOnly: 'This area is available on the web platform only.',
      webOnlyTitle: 'Web-only area',
      openWeb: 'Open the web platform',
      unknownRole: 'Your role is not supported by the mobile app.',
    },
    navigation: {
      missions: 'Jobs',
      messages: 'Messages',
      earnings: 'Earnings',
      wallet: 'Wallet',
      profile: 'Profile',
      map: 'Map',
      team: 'Team',
      home: 'Home',
      agency: 'Agency',
      mission: 'Job',
      tracking: 'Tracking',
      activity: 'Activity',
      directory: 'Directory',
      account: 'Account',
    },
    roles: {
      client: 'Client',
      technicien: 'Technician',
      agence: 'Agency',
      admin: 'Administrator',
      unknown: 'Unknown role',
    },
    placeholder: {
      upcoming: 'Screen planned for a later release.',
    },
  },
  errors: {
    network: 'Check your connection.',
    timeout: 'The server is taking too long to respond. Check your connection.',
    unauthenticated: 'Your session has expired. Please sign in again.',
    forbidden: 'You are not allowed to perform this action.',
    emailNotVerified: 'Your email address is not verified.',
    twoFactorRequired: 'A two-factor authentication code is required.',
    twoFactorSetupRequired:
      'To protect your money, enable two-factor authentication first. You only need to do it once.',
    paymentNotConfirmed: 'Payment not confirmed. No money was committed.',
    notFound: 'Item not found.',
    csrf: 'The request has expired. Please try again.',
    validation: 'Some information is invalid.',
    rateLimited: 'Too many attempts. Please wait before trying again.',
    server: 'An error occurred. Please try again later.',
    contract: 'Unexpected server response.',
    unknown: 'An unexpected error occurred.',
    states: {
      offlineTitle: 'No connection',
      offlineBody:
        'Reliance cannot reach its servers. Check your mobile data or Wi-Fi. Pending actions will be sent as soon as the network is back.',
      serverTitle: 'Something broke',
      limitTitle: 'Too many requests',
      limitAction: 'OK, I will wait',
      genericTitle: 'Unable to load',
      retry: 'Retry',
      support: 'Contact support',
    },
  },
};
