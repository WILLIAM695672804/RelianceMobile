import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { Card, Icon, Text } from '@/shared/ui';

const DAY_MS = 86_400_000;
const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Cases d'un mois, semaines commençant le lundi ; `null` pour les cases hors du mois. */
export function monthCells(year: number, month: number): (string | null)[] {
  const first = Date.UTC(year, month, 1);
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (new Date(first).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, index) => toIso(first + index * DAY_MS)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** Période après un appui : le premier ouvre une période d'un jour, le suivant la clôt. */
export function nextRange(
  current: { from: string; to: string },
  day: string,
): { from: string; to: string } {
  const open = current.from === current.to;
  return open && day > current.from ? { from: current.from, to: day } : { from: day, to: day };
}

export interface MonthRangePickerProps {
  /** Dates au format AAAA-MM-JJ. */
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}

/** Calendrier mensuel à période, dates calculées en temps universel. */
export function MonthRangePicker({ from, to, onChange }: MonthRangePickerProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [shown, setShown] = useState(() => {
    const start = new Date(`${from}T00:00:00Z`);
    const base = Number.isNaN(start.getTime()) ? new Date() : start;
    return { year: base.getUTCFullYear(), month: base.getUTCMonth() };
  });
  const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString(i18n.language, { ...options, timeZone: 'UTC' });
  const cells = monthCells(shown.year, shown.month);
  const firstDay = toIso(Date.UTC(shown.year, shown.month, 1));
  const move = (offset: number) => {
    const target = new Date(Date.UTC(shown.year, shown.month + offset, 1));
    setShown({ year: target.getUTCFullYear(), month: target.getUTCMonth() });
  };
  const arrow = (offset: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(
        offset < 0 ? 'planning:block.previousMonth' : 'planning:block.nextMonth',
      )}
      onPress={() => move(offset)}
      style={{ width: 48, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={offset < 0 ? 'chevronL' : 'chevronR'} size={16} />
    </Pressable>
  );

  return (
    <Card padding={12}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {arrow(-1)}
        <Text variant="labelStrong" align="center" style={{ flex: 1, textTransform: 'capitalize' }}>
          {format(firstDay, { month: 'long', year: 'numeric' })}
        </Text>
        {arrow(1)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {t('planning:block.weekdays')
          .split(' ')
          .map((label, index) => (
            <Text
              key={`jour-${index}`}
              variant="caption"
              tone="muted"
              align="center"
              style={{ flex: 1, fontSize: 10, paddingVertical: 4 }}
            >
              {label}
            </Text>
          ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={`semaine-${week}`} style={{ flexDirection: 'row', marginTop: 4 }}>
          {cells.slice(week * 7, week * 7 + 7).map((iso, index) => {
            if (!iso) return <View key={`vide-${index}`} style={{ flex: 1, height: 44 }} />;
            const edge = iso === from || iso === to;
            const inside = iso > from && iso < to;
            return (
              <Pressable
                key={iso}
                accessibilityRole="button"
                accessibilityLabel={format(iso, { day: 'numeric', month: 'long', year: 'numeric' })}
                accessibilityState={{ selected: edge || inside }}
                onPress={() => onChange(nextRange({ from, to }, iso))}
                style={{
                  flex: 1,
                  height: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: edge ? 10 : 0,
                  backgroundColor: edge
                    ? theme.colors.primary
                    : inside
                      ? theme.tint.primary
                      : undefined,
                }}
              >
                <Text
                  variant="label"
                  tone={edge ? 'onPrimary' : inside ? 'onPrimaryFixed' : 'default'}
                >
                  {String(Number(iso.slice(8)))}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
}
