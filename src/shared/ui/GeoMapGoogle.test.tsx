import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode, Ref } from 'react';

import { ThemeProvider } from '@/core/theme';

import { clusterZoomOf, GeoMapGoogle } from './GeoMapGoogle';

const mockFit = jest.fn();
jest.mock('react-native-maps', () => {
  const { useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const MapView = ({ ref, ...props }: { ref: Ref<unknown>; children?: ReactNode }) => {
    useImperativeHandle(ref, () => ({ fitToCoordinates: mockFit }));
    return <View testID="google" {...props} />;
  };
  return {
    __esModule: true,
    default: MapView,
    Marker: (props: object) => <View testID="repere" {...props} />,
    Circle: (props: object) => <View testID="zone" {...props} />,
    Polyline: (props: object) => <View testID="trace" {...props} />,
    PROVIDER_GOOGLE: 'google',
  };
});

const douala = { latitude: 4.05, longitude: 9.7 };
const pin = (id: string, longitude: number, onPress?: () => void) => ({
  id,
  label: `Awa ${id}`,
  latitude: 4.05,
  longitude,
  onPress,
});

describe('GeoMapGoogle', () => {
  it('convertit l’étendue affichée en zoom de regroupement', () => {
    expect(clusterZoomOf(360, 512)).toBe(0);
    expect(clusterZoomOf(90, 512)).toBe(2);
    expect(clusterZoomOf(0, 512)).toBeNull();
  });

  it('cadre les repères et la zone, trace l’itinéraire et transmet le toucher', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <GeoMapGoogle
          pins={[pin('a', 9.7, onPress), pin('b', 9.9)]}
          you={douala}
          radiusKm={5}
          route={[douala, { latitude: 4.06, longitude: 9.72 }]}
        />
      </ThemeProvider>,
    );
    await fireEvent(screen.getByTestId('google'), 'mapReady');
    expect(mockFit.mock.calls[0]![0]).toHaveLength(5);
    expect(screen.getByTestId('zone').props.radius).toBe(5_000);
    expect(screen.getByTestId('trace').props.coordinates).toHaveLength(2);
    await fireEvent(screen.getAllByTestId('repere')[0]!, 'press', { stopPropagation: jest.fn() });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('recadre à l’apparition d’un repère, non à son déplacement', async () => {
    mockFit.mockClear();
    const map = (longitude?: number) => (
      <ThemeProvider>
        <GeoMapGoogle you={douala} pins={longitude ? [pin('a', longitude)] : []} />
      </ThemeProvider>
    );
    const { rerender } = await render(map());
    await rerender(map(9.8));
    await rerender(map(9.79));
    expect(mockFit).toHaveBeenCalledTimes(1);
  });

  it('rend le point touché et rétablit alors les gestes d’une carte compacte', async () => {
    const onPick = jest.fn();
    await render(
      <ThemeProvider>
        <GeoMapGoogle compact onPick={onPick} />
      </ThemeProvider>,
    );
    const map = screen.getByTestId('google');
    expect(map.props.scrollEnabled).toBe(true);
    await fireEvent(map, 'press', { nativeEvent: { coordinate: douala } });
    expect(onPick).toHaveBeenCalledWith(douala);
  });
});
