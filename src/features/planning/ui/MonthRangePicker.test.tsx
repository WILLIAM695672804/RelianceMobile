import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { planningTranslations } from '../i18n';
import { monthCells, MonthRangePicker, nextRange } from './MonthRangePicker';

describe('monthCells', () => {
  it('aligne le mois sur une semaine commençant le lundi', () => {
    // Le 1er mars 2026 est un dimanche : six cases vides le précèdent.
    const cells = monthCells(2026, 2);
    expect(cells.slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-03-01']);
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(cells.length % 7).toBe(0);
  });

  it('compte 29 jours en février bissextile', () => {
    expect(monthCells(2028, 1).filter(Boolean)).toHaveLength(29);
  });
});

describe('nextRange', () => {
  it('ouvre, clôt puis recommence une période', () => {
    const opened = nextRange({ from: '2026-03-19', to: '2026-03-21' }, '2026-03-10');
    expect(opened).toEqual({ from: '2026-03-10', to: '2026-03-10' });
    expect(nextRange(opened, '2026-03-12')).toEqual({ from: '2026-03-10', to: '2026-03-12' });
    expect(nextRange(opened, '2026-03-08')).toEqual({ from: '2026-03-08', to: '2026-03-08' });
  });
});

describe('MonthRangePicker', () => {
  it('change de mois et transmet le jour choisi', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <MonthRangePicker from="2026-12-30" to="2026-12-30" onChange={onChange} />,
      { translations: [planningTranslations] },
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Mois suivant' }));
    await fireEvent.press(screen.getByRole('button', { name: /^2 janvier 2027$/ }));
    expect(onChange).toHaveBeenCalledWith({ from: '2026-12-30', to: '2027-01-02' });
  });
});
