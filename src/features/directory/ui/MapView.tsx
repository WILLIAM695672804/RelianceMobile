import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme';
import { formatAmount, formatDistance, formatRating } from '@/shared/format';
import {
  Avatar,
  Icon,
  GeoMap,
  type GeoMapHandle,
  Pill,
  Screen,
  TAB_BAR_CLEARANCE,
  Text,
  type IconName,
} from '@/shared/ui';

import { techFacts, type TechSummary } from '@/shared/model';

import { etatApresGlissement, type EtatPanneau, hauteursDuPanneau } from './panneau';

export interface MapViewProps {
  technicians: readonly TechSummary[];
  /** Libellé du champ de recherche flottant (« Plombier près de Bastos »). */
  searchLabel: string;
  /** Réserve la place de la barre d'onglets lorsque la carte est un onglet. */
  withTabBar?: boolean;
  onBack?: () => void;
  onSearch: () => void;
  onFilters?: () => void;
  onRecenter?: () => void;
  onViewProfile: (tech: TechSummary) => void;
}

/** Carte des techniciens proches (maquette `MapScreen`), présentation pure. */
export function MapView(props: MapViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [selectedId, setSelectedId] = useState(props.technicians[0]?.id);
  const mapRef = useRef<GeoMapHandle>(null);
  const zoomIn = useCallback(() => mapRef.current?.zoomIn(), []);
  const zoomOut = useCallback(() => mapRef.current?.zoomOut(), []);

  // Panneau des techniciens : miniature (la carte dégagée), intermédiaire (rangée de fiches) ou
  // plein écran (liste complète). On le fait glisser par la poignée ou l'en-tête.
  const [hauteurEcran, setHauteurEcran] = useState(0);
  // Bas de la barre de recherche : le plein écran s'arrête dessous, elle reste utilisable.
  const [basRecherche, setBasRecherche] = useState(0);
  // En-tête mesuré sur l'appareil (taille du texte, largeur) ; + 8 pour la marge haute du panneau.
  const [hauteurEntete, setHauteurEntete] = useState<number>();
  const reserveBas = (props.withTabBar ? TAB_BAR_CLEARANCE : 24) + insets.bottom;
  const hauteurs = useMemo(
    () =>
      hauteursDuPanneau({
        disponible: Math.max(0, hauteurEcran - basRecherche - 12),
        reserveBas,
        entete: hauteurEntete === undefined ? undefined : hauteurEntete + 8,
      }),
    [hauteurEcran, hauteurEntete, basRecherche, reserveBas],
  );
  const [etat, setEtat] = useState<EtatPanneau>('mi');
  // Position courante, lue par le seul recalage ci-dessous (un effet, hors du rendu).
  const etatCourant = useRef<EtatPanneau>('mi');
  useEffect(() => {
    etatCourant.current = etat;
  }, [etat]);
  // Hauteur visible du panneau. Le panneau garde la hauteur du plein écran et se translate
  // (pilote natif) : faire varier sa hauteur relançait la mise en page à chaque déplacement, et les
  // coordonnées du doigt, mesurées sur l'en-tête qui bougeait, se désynchronisaient (geste perdu).
  const [hauteur] = useState(() => new Animated.Value(hauteurs.mi));
  const translation = useMemo(
    () =>
      hauteur.interpolate({
        inputRange: [hauteurs.mini, hauteurs.plein],
        outputRange: [hauteurs.plein - hauteurs.mini, 0],
        extrapolate: 'clamp',
      }),
    [hauteur, hauteurs],
  );

  // Mesure de l'écran ou changement de la zone système : la position courante est recalée.
  useEffect(() => {
    hauteur.setValue(hauteurs[etatCourant.current]);
  }, [hauteur, hauteurs]);

  const allerA = useCallback(
    (cible: EtatPanneau) => {
      setEtat(cible);
      Animated.spring(hauteur, {
        toValue: hauteurs[cible],
        useNativeDriver: true,
        bounciness: 0,
        speed: 16,
      }).start();
    },
    [hauteur, hauteurs],
  );

  const glissement = useMemo(() => {
    // Le geste se mesure à partir de la hauteur courante, mise en décalage (extractOffset) ;
    // au relâchement, décalage et déplacement sont fusionnés pour choisir la position.
    const relacher = (_: unknown, geste: { vy: number }) => {
      hauteur.flattenOffset();
      hauteur.stopAnimation((valeur) => {
        const bornee = Math.min(hauteurs.plein, Math.max(hauteurs.mini, valeur));
        allerA(etatApresGlissement(bornee, geste.vy, hauteurs));
      });
    };
    return PanResponder.create({
      // Seul un déplacement vertical franc prend la main : les boutons de l'en-tête restent actifs.
      onMoveShouldSetPanResponder: (_, geste) =>
        Math.abs(geste.dy) > 6 && Math.abs(geste.dy) > Math.abs(geste.dx),
      onPanResponderGrant: () => {
        hauteur.stopAnimation();
        hauteur.extractOffset();
      },
      onPanResponderMove: (_, geste) => {
        hauteur.setValue(-geste.dy);
      },
      onPanResponderRelease: relacher,
      onPanResponderTerminate: (e, g) => {
        relacher(e, g);
      },
      onPanResponderTerminationRequest: () => {
        return true;
      },
    });
  }, [allerA, hauteur, hauteurs]);
  useEffect(() => {}, [glissement, hauteurs]);

  const choisir = useCallback(
    (id: string) => {
      setSelectedId(id);
      // Un repère touché alors que le panneau est réduit : sa fiche doit apparaître.
      if (etat === 'mini') allerA('mi');
    },
    [allerA, etat],
  );

  return (
    <Screen scroll={false} bleedBottom testID="carte">
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(event) => setHauteurEcran(event.nativeEvent.layout.height)}
      >
        <GeoMap
          ref={mapRef}
          pins={props.technicians
            .filter((tech) => tech.coordinates)
            .map((tech) => ({
              id: tech.id,
              label: tech.name,
              photo: tech.photo,
              latitude: tech.coordinates!.latitude,
              longitude: tech.coordinates!.longitude,
              color: tech.color,
              onPress: () => choisir(tech.id),
            }))}
          // Recherche en haut, panneau des techniciens en bas : le cadrage les évite.
          padding={{ top: 120, bottom: 420 }}
        />
      </View>

      <View
        style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12 }}
        onLayout={(event) => {
          const { y, height } = event.nativeEvent.layout;
          setBasRecherche(y + height);
        }}
      >
        {props.onBack ? (
          <FloatingButton icon="chevronL" label={t('directory:map.back')} onPress={props.onBack} />
        ) : null}
        <Pressable
          accessibilityRole="search"
          accessibilityLabel={t('directory:map.search')}
          onPress={props.onSearch}
          style={{
            flex: 1,
            height: 48,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 14,
          }}
        >
          <IconGlyph name="search" muted />
          <Text variant="body" tone="muted" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>
            {props.searchLabel}
          </Text>
          {props.onFilters ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('directory:map.filters')}
              onPress={props.onFilters}
              hitSlop={12}
            >
              <IconGlyph name="filter" />
            </Pressable>
          ) : null}
        </Pressable>
      </View>

      {etat !== 'plein' ? (
        <Animated.View
          style={{
            position: 'absolute',
            right: 16,
            bottom: hauteurs.plein + 12,
            gap: 8,
            transform: [{ translateY: translation }],
          }}
        >
          <FloatingButton icon="plus" label={t('directory:map.zoomIn')} onPress={zoomIn} />
          <FloatingButton icon="minus" label={t('directory:map.zoomOut')} onPress={zoomOut} />
          <FloatingButton
            icon="location"
            label={t('directory:map.recenter')}
            onPress={props.onRecenter}
          />
        </Animated.View>
      ) : null}

      <Animated.View
        testID="panneau-techniciens"
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: hauteurs.plein,
            transform: [{ translateY: translation }],
            overflow: 'hidden',
            paddingTop: 8,
            paddingBottom: reserveBas,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: theme.colors.surface,
          },
          theme.shadow.sheet,
        ]}
      >
        <View
          {...glissement.panHandlers}
          onLayout={(event) => setHauteurEntete(event.nativeEvent.layout.height)}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
              etat === 'mini' ? 'directory:map.restore' : 'directory:map.minimize',
            )}
            onPress={() => allerA(etat === 'mini' ? 'mi' : 'mini')}
            hitSlop={{ top: 8, bottom: 8, left: 40, right: 40 }}
            style={{ alignSelf: 'center', paddingVertical: 4, marginBottom: 8 }}
          >
            <View
              style={{
                width: 44,
                height: 5,
                borderRadius: 3,
                backgroundColor: theme.colors.border,
              }}
            />
          </Pressable>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              paddingHorizontal: 20,
              paddingBottom: 14,
            }}
          >
            {/* Titre et badge empilés : côte à côte avec le bouton, le titre se coupait en plein mot. */}
            <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 6 }}>
              <Text
                variant="section"
                accessibilityRole="header"
                numberOfLines={1}
                style={{ fontFamily: theme.fontFamily.display, fontSize: 18 }}
              >
                {t('directory:map.nearby', { count: props.technicians.length })}
              </Text>
              <Pill
                label={t('directory:map.autoMatch')}
                tone="primary"
                icon="bolt"
                size="sm"
                align="flex-start"
              />
            </View>
            <View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(
                  etat === 'plein' ? 'directory:map.collapseList' : 'directory:map.expandList',
                )}
                accessibilityState={{ expanded: etat === 'plein' }}
                onPress={() => allerA(etat === 'plein' ? 'mi' : 'plein')}
                hitSlop={8}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={etat === 'plein' ? 'chevronD' : 'chevronU'} size={18} />
              </Pressable>
            </View>
          </View>
        </View>

        {etat === 'mi' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 10, alignItems: 'flex-start' }}
          >
            {props.technicians.map((tech) => (
              <FicheTechnicien
                key={tech.id}
                tech={tech}
                selected={tech.id === selectedId}
                onSelect={() => setSelectedId(tech.id)}
                onViewProfile={() => props.onViewProfile(tech)}
              />
            ))}
          </ScrollView>
        ) : null}

        {etat === 'plein' ? (
          <ScrollView
            testID="liste-techniciens"
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingBottom: 12 }}
          >
            {props.technicians.map((tech) => (
              <FicheTechnicien
                key={tech.id}
                tech={tech}
                pleineLargeur
                selected={tech.id === selectedId}
                onSelect={() => setSelectedId(tech.id)}
                onViewProfile={() => props.onViewProfile(tech)}
              />
            ))}
          </ScrollView>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

/** Fiche d'un technicien : rangée horizontale (largeur fixe) ou liste plein écran. */
function FicheTechnicien({
  tech,
  selected,
  pleineLargeur = false,
  onSelect,
  onViewProfile,
}: {
  tech: TechSummary;
  selected: boolean;
  pleineLargeur?: boolean;
  onSelect: () => void;
  onViewProfile: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const format = { rating: formatRating, distance: formatDistance };
  const fg = selected ? '#ffffff' : theme.colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={tech.name}
      onPress={onSelect}
      style={{
        width: pleineLargeur ? undefined : 240,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: selected ? theme.colors.primary : theme.colors.border,
        backgroundColor: selected ? theme.colors.primary : theme.colors.background,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <Avatar
          name={tech.name}
          uri={tech.photo}
          color={selected ? '#ffffff' : tech.color}
          size={38}
        />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="labelStrong" numberOfLines={1} style={{ color: fg }}>
            {tech.name}
          </Text>
          <Text
            variant="caption"
            numberOfLines={1}
            style={{ color: fg, opacity: 0.75, fontSize: 11 }}
          >
            {techFacts(tech, format)}
          </Text>
        </View>
      </View>
      {tech.price != null ? (
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <Text variant="caption" style={{ color: fg, opacity: 0.75, fontSize: 11 }}>
            {t('directory:map.diagnosticRate')}
          </Text>
          <Text
            variant="bodyStrong"
            style={{ color: fg, fontFamily: theme.fontFamily.bodyBold, fontSize: 14 }}
          >
            {formatAmount(tech.price)}
          </Text>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('directory:map.viewProfile')} · ${tech.name}`}
        onPress={onViewProfile}
        style={{
          marginTop: 10,
          height: 40,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? '#ffffff' : theme.colors.text,
        }}
      >
        <Text
          variant="labelStrong"
          style={{ color: selected ? theme.colors.primary : theme.colors.background }}
        >
          {t('directory:map.viewProfile')}
        </Text>
      </Pressable>
    </Pressable>
  );
}

function IconGlyph({ name, muted = false }: { name: IconName; muted?: boolean }) {
  return <Icon name={name} size={18} tone={muted ? 'muted' : 'default'} />;
}

/** Bouton rond posé sur la carte (retour, filtres, zoom, recentrage). */
function FloatingButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={!onPress}
      style={{
        width: 48,
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: onPress ? 1 : 0.6,
      }}
    >
      <IconGlyph name={icon} />
    </Pressable>
  );
}
