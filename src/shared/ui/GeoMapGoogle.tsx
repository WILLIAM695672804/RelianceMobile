import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import MapView, { Circle, Marker, Polyline, PROVIDER_GOOGLE, type LatLng } from 'react-native-maps';

import { useTheme } from '@/core/theme';

import {
  boundsOf,
  clusterPins,
  DEFAULT_CENTER,
  framePointsOf,
  type GeoMapProps,
} from './geoMapModel';
import { PinMark, YouMark } from './mapMarks';

/** Google compte le zoom en tuiles de 256 points, `clusterPins` en tuiles de 512 : un cran d'écart. */
export function clusterZoomOf(longitudeDelta: number, width: number): number | null {
  if (!(longitudeDelta > 0) || !(width > 0)) return null;
  return Math.log2((360 * width) / (512 * longitudeDelta));
}

/** Marge du cadrage, en points, ajoutée à celle des panneaux superposés. */
const FRAME_MARGIN = 40;
const EDGE_PADDING = {
  top: FRAME_MARGIN,
  bottom: FRAME_MARGIN,
  left: FRAME_MARGIN,
  right: FRAME_MARGIN,
};
/** Délai au-delà duquel l'image d'un repère est figée : la redessiner sans cesse coûte cher. */
const MARK_SETTLE_MS = 1_000;

const bare = ({ latitude, longitude }: LatLng): LatLng => ({ latitude, longitude });

/** Repère dont l'image native est figée une fois son contenu dessiné. */
function StillMarker(props: {
  coordinate: LatLng;
  anchor: { x: number; y: number };
  onPress?: () => void;
  children: ReactNode;
}) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), MARK_SETTLE_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Marker
      coordinate={props.coordinate}
      anchor={props.anchor}
      tracksViewChanges={!settled}
      onPress={(event) => {
        // Sans cela, la carte recevrait aussi le toucher.
        event.stopPropagation();
        props.onPress?.();
      }}
    >
      {props.children}
    </Marker>
  );
}

/** Carte Google Maps. Exige le module natif et la clé inscrits à la compilation. */
export function GeoMapGoogle({
  pins = [],
  you = null,
  radiusKm = null,
  zoneCenter = null,
  compact = false,
  padding,
  focus = null,
  route,
  onPick,
  ref,
  testID,
}: GeoMapProps) {
  const theme = useTheme();
  const gestures = !compact || onPick !== undefined;
  const mapRef = useRef<MapView>(null);
  const width = useRef(0);
  const [zoom, setZoom] = useState<number | null>(null);

  const zoomBy = useCallback((delta: number) => {
    void mapRef.current?.getCamera().then((camera) => {
      mapRef.current?.animateCamera({ zoom: (camera.zoom ?? 12) + delta }, { duration: 250 });
    });
  }, []);
  useImperativeHandle(ref, () => ({ zoomIn: () => zoomBy(1), zoomOut: () => zoomBy(-1) }), [
    zoomBy,
  ]);

  const framePoints = framePointsOf({ pins, you, radiusKm, zoneCenter });
  const center = framePoints[0] ?? DEFAULT_CENTER;
  const zone = zoneCenter ?? you;
  const fit = (points: readonly LatLng[], animated: boolean) =>
    mapRef.current?.fitToCoordinates(points.map(bare), { edgePadding: EDGE_PADDING, animated });

  // Un repère apparu après l'ouverture (position du technicien) recadre la carte, une seule fois.
  const framed = useRef(framePoints.length);
  useEffect(() => {
    const appeared = framePoints.length > framed.current;
    framed.current = framePoints.length;
    if (appeared && !onPick && boundsOf(framePoints)) fit(framePoints, true);
    // Seul le nombre de points importe : un simple déplacement ne doit pas bousculer la carte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framePoints.length]);

  // Recadrage sur le point mis en avant ; l'affichage initial relève du cadrage d'ensemble.
  const focusKey = focus ? `${focus.latitude},${focus.longitude}` : null;
  const initialFocus = useRef(focusKey);
  useEffect(() => {
    if (!focus || focusKey === initialFocus.current) return;
    initialFocus.current = null;
    mapRef.current?.animateCamera({ center: bare(focus), zoom: 13.5 }, { duration: 900 });
    // `focus` est décrit par `focusKey`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  return (
    <View
      testID={testID}
      style={{ flex: 1, backgroundColor: theme.colors.surfaceMuted }}
      onLayout={(event) => {
        width.current = event.nativeEvent.layout.width;
      }}
    >
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        initialCamera={{ center: bare(center), zoom: compact ? 12.5 : 13.5, heading: 0, pitch: 0 }}
        // Le logo Google doit rester visible : la carte le décale au-dessus des panneaux.
        mapPadding={{
          top: padding?.top ?? 0,
          bottom: padding?.bottom ?? 0,
          left: padding?.left ?? 0,
          right: padding?.right ?? 0,
        }}
        onMapReady={() => {
          if (boundsOf(framePoints)) fit(framePoints, false);
        }}
        onRegionChangeComplete={(region) =>
          setZoom(clusterZoomOf(region.longitudeDelta, width.current))
        }
        onPress={onPick ? ({ nativeEvent: { coordinate } }) => onPick(bare(coordinate)) : undefined}
        scrollEnabled={gestures}
        zoomEnabled={gestures}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        showsMyLocationButton={false}
      >
        {zone && radiusKm ? (
          <Circle
            center={bare(zone)}
            radius={radiusKm * 1_000}
            fillColor={`${theme.colors.primary}24`}
            strokeColor={theme.colors.primary}
            strokeWidth={1.5}
          />
        ) : null}
        {route && route.length > 1 ? (
          <Polyline
            coordinates={route.map(bare)}
            strokeColor={theme.colors.primary}
            strokeWidth={5}
          />
        ) : null}
        {clusterPins(pins, zoom).map(({ lead, members }) => {
          const count = members.length;
          const openCluster = () => {
            if (boundsOf(members)) fit(members, true);
            else zoomBy(3);
          };
          return (
            <StillMarker
              // Le nombre fait partie de l'image figée : elle est recréée lorsqu'il change.
              key={`${lead.id}-${count}`}
              coordinate={bare(lead)}
              anchor={{ x: 0.5, y: 1 }}
              onPress={count > 1 ? openCluster : lead.onPress}
            >
              <PinMark lead={lead} count={count} compact={compact} />
            </StillMarker>
          );
        })}
        {you ? (
          <StillMarker coordinate={bare(you)} anchor={{ x: 0.5, y: 0.5 }}>
            <YouMark />
          </StillMarker>
        ) : null}
      </MapView>
    </View>
  );
}
