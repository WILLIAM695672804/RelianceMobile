import { etatApresGlissement, hauteursDuPanneau } from './panneau';

const hauteurs = { mini: 150, mi: 310, plein: 760 };

describe('etatApresGlissement', () => {
  it('relâché sans élan, le panneau rejoint la position la plus proche', () => {
    expect(etatApresGlissement(170, 0, hauteurs)).toBe('mini');
    expect(etatApresGlissement(300, 0, hauteurs)).toBe('mi');
    expect(etatApresGlissement(700, 0, hauteurs)).toBe('plein');
  });

  it('un geste rapide vers le haut ouvre le panneau, vers le bas le referme', () => {
    // vitesse en points par milliseconde, positive vers le bas (convention de PanResponder).
    expect(etatApresGlissement(330, -1.5, hauteurs)).toBe('plein');
    expect(etatApresGlissement(300, 1.5, hauteurs)).toBe('mini');
  });

  it('l’élan ne fait pas sortir des positions extrêmes', () => {
    expect(etatApresGlissement(760, -3, hauteurs)).toBe('plein');
    expect(etatApresGlissement(150, 3, hauteurs)).toBe('mini');
  });
});

describe('hauteursDuPanneau', () => {
  it('ordonne miniature, intermédiaire et plein écran selon la place disponible', () => {
    const h = hauteursDuPanneau({ disponible: 800, reserveBas: 120 });
    expect(h.mini).toBeLessThan(h.mi);
    expect(h.mi).toBeLessThan(h.plein);
    expect(h.plein).toBe(800);
  });

  it('sur un écran trop court, le plein écran ne descend jamais sous l’intermédiaire', () => {
    const h = hauteursDuPanneau({ disponible: 200, reserveBas: 120 });
    expect(h.plein).toBeGreaterThanOrEqual(h.mi);
  });

  it('suit la hauteur mesurée de l’en-tête, pour ne jamais rogner les fiches', () => {
    const petit = hauteursDuPanneau({ disponible: 800, reserveBas: 120, entete: 80 });
    const grand = hauteursDuPanneau({ disponible: 800, reserveBas: 120, entete: 130 });
    expect(grand.mini - petit.mini).toBe(50);
    expect(grand.mi - petit.mi).toBe(50);
  });
});
