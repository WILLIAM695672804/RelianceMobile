import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  type CameraRef,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/core/theme';

import {
  boundsOf,
  circlePolygon,
  clusterPins,
  DEFAULT_CENTER,
  framePointsOf,
  MAP_STYLE_URL,
  type GeoMapProps,
} from './geoMapModel';
import { PinMark, YouMark } from './mapMarks';

/** Carte MapLibre (tuiles OpenFreeMap) : repli des versions dépourvues de Google Maps. */
export function GeoMapLibre({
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
  const mapRef = useRef<MapRef>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const cameraRef = useRef<CameraRef>(null);
  useImperativeHandle(ref, () => {
    const zoomBy = (delta: number) => {
      void mapRef.current
        ?.getZoom()
        .then((zoom) => cameraRef.current?.zoomTo(zoom + delta, { duration: 250 }));
    };
    return { zoomIn: () => zoomBy(1), zoomOut: () => zoomBy(-1) };
  }, []);
  const circleCenter = zoneCenter ?? you;
  const zone = useMemo(
    () => (circleCenter && radiusKm ? circlePolygon(circleCenter, radiusKm) : null),
    [circleCenter, radiusKm],
  );

  const routeLine = useMemo(
    (): GeoJSON.Feature | null =>
      route && route.length > 1
        ? {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: route.map((point) => [point.longitude, point.latitude]),
            },
          }
        : null,
    [route],
  );

  const framePoints = framePointsOf({ pins, you, radiusKm, zoneCenter });
  const bounds = boundsOf(framePoints);
  const center = framePoints[0] ?? DEFAULT_CENTER;
  const viewPadding = {
    top: padding?.top ?? 40,
    bottom: padding?.bottom ?? 40,
    left: padding?.left ?? 40,
    right: padding?.right ?? 40,
  };
  // Un repère apparu après l'ouverture (position du technicien) recadre la carte, une seule fois.
  const framed = useRef(framePoints.length);
  useEffect(() => {
    const appeared = framePoints.length > framed.current;
    framed.current = framePoints.length;
    if (appeared && !onPick && bounds) {
      cameraRef.current?.fitBounds(bounds, { padding: viewPadding, duration: 600 });
    }
    // Seul le nombre de points importe : un simple déplacement ne doit pas bousculer la carte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framePoints.length]);

  // Recadrage sur le point mis en avant ; l'affichage initial relève du cadrage d'ensemble.
  const focusKey = focus ? `${focus.latitude},${focus.longitude}` : null;
  const initialFocus = useRef(focusKey);
  useEffect(() => {
    if (!focus || focusKey === initialFocus.current) return;
    initialFocus.current = null;
    cameraRef.current?.flyTo({
      center: [focus.longitude, focus.latitude],
      zoom: 12.5,
      padding: viewPadding,
      duration: 900,
    });
    // `focus` est décrit par `focusKey`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: theme.colors.surfaceMuted }}>
      <Map
        ref={mapRef}
        onRegionDidChange={(event) => setZoom(event.nativeEvent.zoom)}
        onPress={
          onPick
            ? ({ nativeEvent: { lngLat } }) => onPick({ longitude: lngLat[0], latitude: lngLat[1] })
            : undefined
        }
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE_URL}
        logo={false}
        compass={!compact}
        attribution={!compact}
        dragPan={gestures}
        touchZoom={gestures}
        doubleTapZoom={gestures}
        touchRotate={false}
        touchPitch={false}
      >
        <Camera
          ref={cameraRef}
          initialViewState={
            bounds
              ? { bounds, padding: viewPadding }
              : {
                  center: [center.longitude, center.latitude],
                  zoom: compact ? 11.5 : 12.5,
                  padding: viewPadding,
                }
          }
        />
        {zone ? (
          <GeoJSONSource id="zone" data={zone}>
            <Layer
              id="zone-fill"
              type="fill"
              paint={{ 'fill-color': theme.colors.primary, 'fill-opacity': 0.14 }}
            />
            <Layer
              id="zone-line"
              type="line"
              paint={{ 'line-color': theme.colors.primary, 'line-width': 1.5 }}
            />
          </GeoJSONSource>
        ) : null}
        {routeLine ? (
          <GeoJSONSource id="route" data={routeLine}>
            <Layer
              id="route-line"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': theme.colors.primary, 'line-width': 5 }}
            />
          </GeoJSONSource>
        ) : null}
        {/* Marge réservée au badge : le repère natif rogne ce qui déborde de sa vue. */}
        {clusterPins(pins, zoom).map(({ lead, members }) => {
          const count = members.length;
          const openCluster = () => {
            const frame = boundsOf(members);
            if (frame) cameraRef.current?.fitBounds(frame, { padding: viewPadding, duration: 400 });
            else cameraRef.current?.zoomTo((zoom ?? 10) + 3, { duration: 400 });
          };
          return (
            <Marker
              key={lead.id}
              id={lead.id}
              lngLat={[lead.longitude, lead.latitude]}
              anchor="bottom"
              onPress={count > 1 ? openCluster : lead.onPress}
            >
              <PinMark lead={lead} count={count} compact={compact} />
            </Marker>
          );
        })}
        {you ? (
          <Marker id="you" lngLat={[you.longitude, you.latitude]} anchor="center">
            <YouMark />
          </Marker>
        ) : null}
      </Map>
    </View>
  );
}
