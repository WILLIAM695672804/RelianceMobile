/**
 * Classes de taille de fenêtre. `medium`, `expanded` et `large` suivent les seuils
 * Material 3 (600 et 840 dp) ; `compact` isole les téléphones de moins de 360 dp,
 * fréquents sur le marché visé, où les grilles à trois colonnes deviennent illisibles.
 */
export const SIZE_CLASSES = ['compact', 'medium', 'expanded', 'large'] as const;

export type SizeClass = (typeof SIZE_CLASSES)[number];

export function sizeClassOf(width: number): SizeClass {
  if (width < 360) return 'compact';
  if (width < 600) return 'medium';
  if (width < 840) return 'expanded';
  return 'large';
}

/** Gouttières : 20 points sur téléphone standard, comme les maquettes Clean Lavender. */
const GUTTERS: Record<SizeClass, number> = {
  compact: 20,
  medium: 20,
  expanded: 24,
  large: 32,
};

/** Marge latérale d'un écran, en points. */
export function gutterFor(sizeClass: SizeClass): number {
  return GUTTERS[sizeClass];
}

/**
 * Nombre de colonnes tenant dans `available` points pour des tuiles d'au moins
 * `minTileWidth` points séparées de `gap`.
 */
export function columnsFor(
  available: number,
  minTileWidth: number,
  gap: number,
  cap?: number,
): number {
  const fitting = Math.floor((available + gap) / (minTileWidth + gap));
  const columns = Math.max(1, fitting);
  return cap === undefined ? columns : Math.min(columns, cap);
}

const MAX_CONTENT_WIDTHS: Record<SizeClass, number | undefined> = {
  compact: undefined,
  medium: undefined,
  expanded: 640,
  large: 720,
};

/** Largeur de contenu maximale, au-delà de laquelle le contenu est centré. */
export function maxContentWidthFor(sizeClass: SizeClass): number | undefined {
  return MAX_CONTENT_WIDTHS[sizeClass];
}

/** Largeur des maquettes, en points. */
const DESIGN_WIDTH = 390;
/** En deçà, le texte deviendrait illisible. */
const MIN_TYPE_SCALE = 0.84;

/** Agrandissement du système absorbé sur les écrans plus étroits que les maquettes. */
const ABSORBED_FONT_SCALE = 1.15;

/**
 * Facteur appliqué à toute la typographie. Sous la largeur des maquettes, le texte rétrécit en
 * proportion de l'écran, afin que les mêmes libellés tiennent sur les mêmes lignes. Un léger
 * agrandissement demandé au système y est absorbé ; au-delà, le surplus reste honoré.
 */
export function typeScaleFor(width: number, fontScale = 1): number {
  const sizeClass = sizeClassOf(width);
  if (sizeClass === 'large') return 1.12;
  if (sizeClass === 'expanded') return 1.08;
  if (width >= DESIGN_WIDTH) return 1;
  const absorbed = Math.min(ABSORBED_FONT_SCALE, Math.max(1, fontScale));
  return Math.max(MIN_TYPE_SCALE, width / DESIGN_WIDTH) / absorbed;
}

/**
 * Plafond de la mise à l'échelle demandée par le système : au-delà, les mises en page
 * se rompent. Le réglage d'accessibilité reste honoré jusqu'à ce seuil.
 */
export const MAX_FONT_SCALE = 1.4;

/** Cible tactile minimale recommandée par Material 3, en points. */
export const MIN_TOUCH_TARGET = 48;
