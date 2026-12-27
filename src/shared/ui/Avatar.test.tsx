import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('affiche la photo de profil lorsqu’elle existe', async () => {
    await renderWithProviders(
      <Avatar name="Paul Mbarga" uri="http://api.test/storage/avatars/p.jpg" />,
    );
    expect(screen.getByTestId('avatar-photo')).toHaveProp('source', {
      uri: 'http://api.test/storage/avatars/p.jpg',
    });
    expect(screen.queryByText('PM')).toBeNull();
  });

  it('revient aux initiales si la photo est injoignable', async () => {
    await renderWithProviders(
      <Avatar name="Paul Mbarga" uri="http://api.test/storage/avatars/p.jpg" />,
    );
    await fireEvent(screen.getByTestId('avatar-photo'), 'error');
    expect(screen.getByText('PM')).toBeOnTheScreen();
  });
});
