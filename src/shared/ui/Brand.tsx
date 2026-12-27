import { useEffect, useId, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';

import { BRAND_INK, BRAND_ORANGE, useTheme } from '@/core/theme';

import {
  DOMAIN_SHAPES,
  HEADER_PATTERN,
  KEY,
  KEY_GAP,
  NUT,
  WORDMARK,
  type DomainName,
} from './brandShapes';
import { Icon, type IconName } from './Icon';
import { useReducedMotion } from './useReducedMotion';

const MARK_BOX = '-106 -106 212 212';
/** Cadre élargi des animations : la clé déborde de l'écrou en pivotant. */
const MOTION_BOX = '-115 -115 230 230';

export interface LogoMarkProps {
  size?: number;
  /** Couleur de l'écrou ; à défaut, celle du texte. */
  color?: string;
}

/** Symbole de la marque : écrou hexagonal et clé en R. */
export function LogoMark({ size = 40, color }: LogoMarkProps) {
  const theme = useTheme();
  const maskId = `ecrou${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox={MARK_BOX}>
      <Defs>
        <Mask id={maskId} maskUnits="userSpaceOnUse" x={-150} y={-150} width={300} height={300}>
          <Rect x={-150} y={-150} width={300} height={300} fill="#ffffff" />
          <Path d={KEY_GAP} fill="#000000" fillRule="evenodd" />
        </Mask>
      </Defs>
      <G mask={`url(#${maskId})`}>
        <Path d={NUT} fill={color ?? theme.colors.text} fillRule="evenodd" />
      </G>
      <Path d={KEY} fill={BRAND_ORANGE} fillRule="evenodd" />
    </Svg>
  );
}

/** Logo horizontal : symbole suivi du mot « Reliance ». */
export function Logo({ size = 40, color }: LogoMarkProps) {
  const theme = useTheme();
  const height = size * 0.42;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Reliance"
      style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.2 }}
    >
      <LogoMark size={size} color={color} />
      <Svg width={(height * 308.9) / 60} height={height} viewBox="0 -58 308.9 60">
        <Path d={WORDMARK} fill={color ?? theme.colors.text} />
      </Svg>
    </View>
  );
}

export interface DomainIconProps {
  /** Dessin du domaine ; à défaut, l'icône `fallback` est logée dans l'écrou. */
  domain?: DomainName;
  fallback?: IconName;
  size?: number;
  /** Couleur de l'écrou ; à défaut, celle du texte. */
  color?: string;
}

/** Icône hexagonale d'un domaine d'intervention. */
export function DomainIcon({ domain, fallback = 'wrench', size = 56, color }: DomainIconProps) {
  const theme = useTheme();
  const base = color ?? theme.colors.text;
  if (!domain) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox={MARK_BOX} style={StyleSheet.absoluteFill}>
          <Path d={NUT} fill={base} fillRule="evenodd" />
        </Svg>
        <Icon name={fallback} size={size * 0.4} color={BRAND_ORANGE} />
      </View>
    );
  }
  const shape = DOMAIN_SHAPES[domain];
  return (
    <Svg width={size} height={size} viewBox={MARK_BOX}>
      <Path d={shape.base} fill={base} fillRule="evenodd" />
      <Path d={shape.accent} fill={BRAND_ORANGE} fillRule="evenodd" />
    </Svg>
  );
}

/** Motif d'outils en filigrane des en-têtes sombres ; occupe tout son parent. */
export function HeaderPattern() {
  // Dimensions mesurées : sous Android, un tracé en pourcentage garde la taille de la première
  // mise en page et se trouve coupé lorsque l'en-tête grandit.
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: Math.ceil(layout.width), height: Math.ceil(layout.height) })
      }
    >
      {size ? <PatternTile {...size} /> : null}
    </View>
  );
}

function PatternTile({ width, height }: { width: number; height: number }) {
  return (
    <Svg
      key={`${width}x${height}`}
      width={width}
      height={height}
      viewBox="0 0 390 310"
      preserveAspectRatio="xMidYMid slice"
    >
      {HEADER_PATTERN.map((item) => (
        <Path
          key={item.transform}
          d={item.d}
          transform={item.transform}
          fill="#ffffff"
          fillOpacity={0.06}
          fillRule="evenodd"
        />
      ))}
    </Svg>
  );
}

/** Calque animé d'un seul tracé, dans le cadre des animations. */
function Layer({ size, d, fill, style }: { size: number; d: string; fill: string; style: object }) {
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={size} height={size} viewBox={MOTION_BOX}>
        <Path d={d} fill={fill} fillRule="evenodd" />
      </Svg>
    </Animated.View>
  );
}

export interface BrandLoaderProps {
  size?: number;
  /** Annonce faite aux lecteurs d'écran. */
  label: string;
  testID?: string;
}

/**
 * Chargement de la marque : la clé serre l'écrou d'un sixième de tour, en boucle de 1,4 s.
 * Immobile lorsque l'utilisateur a réduit les animations.
 */
export function BrandLoader({ size = 128, label, testID }: BrandLoaderProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [cycle] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) {
      cycle.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(cycle, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [cycle, reduceMotion]);

  const key = {
    transform: [
      {
        rotate: cycle.interpolate({
          inputRange: [0, 0.32, 0.58, 0.72, 1],
          outputRange: ['0deg', '-18deg', '4deg', '0deg', '0deg'],
        }),
      },
    ],
  };
  const nut = {
    transform: [
      {
        rotate: cycle.interpolate({
          inputRange: [0, 0.32, 0.58, 0.72, 1],
          outputRange: ['0deg', '0deg', '65deg', '60deg', '60deg'],
        }),
      },
    ],
  };
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{ width: size, height: size }}
    >
      <Layer size={size} d={NUT} fill={theme.colors.text} style={nut} />
      <Layer size={size} d={KEY_GAP} fill={theme.colors.background} style={key} />
      <Layer size={size} d={KEY} fill={BRAND_ORANGE} style={key} />
    </View>
  );
}

/** Durée de l'animation de démarrage, en millisecondes. */
export const SPLASH_DURATION = 1900;

/** Démarrage : l'écrou apparaît, la clé s'y engage et le serre, puis le mot monte. */
export function BrandSplash({ width = 230 }: { width?: number }) {
  const reduceMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  // Le dessin des maquettes mesure 328,9 unités de large, l'écrou y étant centré en (164,45 ; 110).
  const unit = width / 328.9;
  const mark = 230 * unit;
  const wordHeight = 80 * unit;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const run = Animated.timing(progress, {
      toValue: 1,
      duration: SPLASH_DURATION,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [progress, reduceMotion]);

  const at = (inputRange: number[], outputRange: number[] | string[]) =>
    progress.interpolate({ inputRange, outputRange: outputRange as number[] });
  const nut = {
    opacity: at([0, 0.28, 1], [0, 1, 1]),
    transform: [
      { scale: at([0, 0.38, 1], [0.3, 1, 1]) },
      {
        rotate: at(
          [0, 0.38, 0.7, 0.84, 0.92, 1],
          ['-120deg', '0deg', '0deg', '65deg', '60deg', '60deg'],
        ),
      },
    ],
  };
  const key = {
    opacity: at([0, 0.26, 0.3, 1], [0, 0, 1, 1]),
    transform: [
      { translateX: at([0, 0.26, 0.54, 0.6, 1], [80 * unit, 80 * unit, -4 * unit, 0, 0]) },
      { translateY: at([0, 0.26, 0.54, 0.6, 1], [138 * unit, 138 * unit, -7 * unit, 0, 0]) },
      {
        rotate: at(
          [0, 0.6, 0.71, 0.84, 0.92, 1],
          ['0deg', '0deg', '-16deg', '4deg', '0deg', '0deg'],
        ),
      },
    ],
  };
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Reliance"
      style={{ width, alignItems: 'center' }}
    >
      <View style={{ width: mark, height: mark }}>
        <Layer size={mark} d={NUT} fill="#ffffff" style={nut} />
        <Layer size={mark} d={KEY_GAP} fill={BRAND_INK} style={key} />
        <Layer size={mark} d={KEY} fill={BRAND_ORANGE} style={key} />
      </View>
      <View style={{ width, height: wordHeight, overflow: 'hidden' }}>
        <Animated.View
          style={{
            transform: [{ translateY: at([0, 0.62, 0.92, 1], [90 * unit, 90 * unit, 0, 0]) }],
          }}
        >
          <Svg width={width} height={wordHeight} viewBox="0 232 328.9 80">
            <Path d={WORDMARK} transform="translate(10 300)" fill="#ffffff" />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}
