import { screen, userEvent } from '@testing-library/react-native';

import { createMemoryStore } from '@/core/storage';
import { authTranslations, createOnboardingFlag } from '@/features/auth';
import { Text } from '@/shared/ui';
import { renderWithProviders } from '@/test/render';

import { OnboardingGate } from './OnboardingGate';

const child = <Text>Espace invité</Text>;

describe('OnboardingGate', () => {
  it('affiche le fil au premier lancement', async () => {
    const flag = createOnboardingFlag(createMemoryStore());
    await renderWithProviders(<OnboardingGate flag={flag}>{child}</OnboardingGate>, {
      translations: [authTranslations],
    });

    expect(screen.getByTestId('onboarding')).toBeOnTheScreen();
    expect(screen.queryByText('Espace invité')).toBeNull();
  });

  it('mène à la connexion et retient la visite', async () => {
    const store = createMemoryStore();
    await renderWithProviders(
      <OnboardingGate flag={createOnboardingFlag(store)}>{child}</OnboardingGate>,
      { translations: [authTranslations] },
    );

    await userEvent.setup().press(screen.getByRole('button', { name: 'Passer' }));

    expect(screen.getByText('Espace invité')).toBeOnTheScreen();
    expect(createOnboardingFlag(store).seen()).toBe(true);
  });

  it('s’efface aux lancements suivants', async () => {
    const store = createMemoryStore();
    createOnboardingFlag(store).markSeen();
    await renderWithProviders(
      <OnboardingGate flag={createOnboardingFlag(store)}>{child}</OnboardingGate>,
      { translations: [authTranslations] },
    );

    expect(screen.getByText('Espace invité')).toBeOnTheScreen();
  });
});
