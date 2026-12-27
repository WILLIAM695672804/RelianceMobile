import {
  columnsFor,
  gutterFor,
  maxContentWidthFor,
  sizeClassOf,
  typeScaleFor,
  SIZE_CLASSES,
} from './breakpoints';

describe('sizeClassOf', () => {
  it('classe les téléphones d’entrée de gamme en compact', () => {
    expect(sizeClassOf(320)).toBe('compact');
    expect(sizeClassOf(359)).toBe('compact');
  });

  it('classe les téléphones courants en medium', () => {
    expect(sizeClassOf(360)).toBe('medium');
    expect(sizeClassOf(412)).toBe('medium');
    expect(sizeClassOf(599)).toBe('medium');
  });

  it('classe les tablettes en expanded puis large', () => {
    expect(sizeClassOf(600)).toBe('expanded');
    expect(sizeClassOf(839)).toBe('expanded');
    expect(sizeClassOf(840)).toBe('large');
    expect(sizeClassOf(1280)).toBe('large');
  });

  it('couvre les quatre classes', () => {
    expect(SIZE_CLASSES).toEqual(['compact', 'medium', 'expanded', 'large']);
  });
});

describe('gutterFor', () => {
  it('élargit la gouttière avec la classe de taille', () => {
    expect(gutterFor('compact')).toBe(20);
    expect(gutterFor('medium')).toBe(20);
    expect(gutterFor('expanded')).toBe(24);
    expect(gutterFor('large')).toBe(32);
  });
});

describe('columnsFor', () => {
  it('déduit le nombre de colonnes de la largeur utile et de la largeur minimale de tuile', () => {
    expect(columnsFor(320, 100, 12)).toBe(2);
    expect(columnsFor(412, 100, 12)).toBe(3);
    expect(columnsFor(800, 100, 12)).toBe(7);
  });

  it('rend toujours au moins une colonne', () => {
    expect(columnsFor(80, 200, 12)).toBe(1);
  });

  it('respecte un plafond lorsqu’il est fourni', () => {
    expect(columnsFor(1280, 100, 12, 4)).toBe(4);
  });
});

describe('maxContentWidthFor', () => {
  it('ne borne pas les téléphones et borne les grands écrans', () => {
    expect(maxContentWidthFor('compact')).toBeUndefined();
    expect(maxContentWidthFor('medium')).toBeUndefined();
    expect(maxContentWidthFor('expanded')).toBe(640);
    expect(maxContentWidthFor('large')).toBe(720);
  });
});

describe('typeScaleFor', () => {
  it('suit la largeur de l’écran sous celle des maquettes, jusqu’à un plancher', () => {
    expect(typeScaleFor(390)).toBe(1);
    expect(typeScaleFor(412)).toBe(1);
    expect(typeScaleFor(351)).toBeCloseTo(0.9);
    expect(typeScaleFor(280)).toBe(0.84);
  });

  it('absorbe un léger agrandissement du système sur écran étroit et honore le surplus', () => {
    expect(typeScaleFor(351, 1.15) * 1.15).toBeCloseTo(0.9);
    expect(typeScaleFor(351, 1.3) * 1.3).toBeGreaterThan(1);
    expect(typeScaleFor(412, 1.15)).toBe(1);
  });

  it('agrandit le texte des tablettes', () => {
    expect(typeScaleFor(700)).toBeGreaterThan(1);
    expect(typeScaleFor(1000)).toBeGreaterThan(typeScaleFor(700));
  });
});
