/**
 * Panneau des techniciens de la carte : trois positions entre lesquelles l'utilisateur fait
 * glisser le panneau. Logique pure, sans dépendance à React Native, pour être testée seule.
 */
export type EtatPanneau = 'mini' | 'mi' | 'plein';

export type HauteursPanneau = Record<EtatPanneau, number>;

/** Poignée et titre, avant mesure sur l'appareil : ce qui reste visible en miniature. */
export const HAUTEUR_ENTETE = 110;
/** Rangée horizontale des fiches, en position intermédiaire. */
export const HAUTEUR_RANGEE = 166;

/** Durée (ms) sur laquelle l'élan du geste est projeté avant de choisir la position. */
const PROJECTION_ELAN_MS = 180;

/**
 * Hauteur du panneau dans chaque position.
 * @param disponible hauteur de l'écran de la carte
 * @param reserveBas place laissée sous le contenu (barre d'onglets et zone système)
 * @param entete hauteur mesurée de la poignée et du titre (varie avec la taille du texte)
 */
export function hauteursDuPanneau({
  disponible,
  reserveBas,
  entete = HAUTEUR_ENTETE,
}: {
  disponible: number;
  reserveBas: number;
  entete?: number;
}): HauteursPanneau {
  const mini = entete + reserveBas;
  const mi = mini + HAUTEUR_RANGEE;
  return { mini, mi, plein: Math.max(mi, disponible) };
}

/**
 * Position atteinte au relâchement : celle dont la hauteur est la plus proche de la hauteur
 * projetée, compte tenu de l'élan (`vitesse` en points/ms, positive vers le bas, comme `vy`
 * de PanResponder).
 */
export function etatApresGlissement(
  hauteur: number,
  vitesse: number,
  hauteurs: HauteursPanneau,
): EtatPanneau {
  const projetee = hauteur - vitesse * PROJECTION_ELAN_MS;
  const etats: EtatPanneau[] = ['mini', 'mi', 'plein'];
  return etats.reduce((meilleur, etat) =>
    Math.abs(hauteurs[etat] - projetee) < Math.abs(hauteurs[meilleur] - projetee) ? etat : meilleur,
  );
}
