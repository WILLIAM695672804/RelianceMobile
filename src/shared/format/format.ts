/** Espace insécable : séparateur de milliers et d'unité en typographie française. */
const NBSP = ' ';

const pad = (value: number) => value.toString().padStart(2, '0');

/** Montant en francs CFA, arrondi à l'unité : « 15 000 FCFA ». */
export function formatAmount(value: number): string {
  const rounded = Math.round(value);
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${rounded < 0 ? '-' : ''}${digits}${NBSP}FCFA`;
}

/** Entier à milliers séparés, sans devise (« 1 240 »). */
export function formatNumber(value: number): string {
  return formatAmount(value).replace(/\s?FCFA$/, '');
}

/** Distance : mètres sous le kilomètre, sinon kilomètres à une décimale. */
export function formatDistance(kilometres: number): string {
  if (kilometres < 1) return `${Math.round(kilometres * 1000)}${NBSP}m`;
  const rounded = Math.round(kilometres * 10) / 10;
  return `${rounded.toString().replace('.', ',')}${NBSP}km`;
}

/** Note sur 5 à une décimale : « 4,8 ». */
export function formatRating(rating: number): string {
  return rating.toFixed(1).replace('.', ',');
}

/** Durée en heures, décimale séparée par une virgule et entiers sans décimale : « 1,5 h », « 2 h ». */
export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded.toString().replace('.', ',')}${NBSP}h`;
}

/** Date locale jour/mois/année ; chaîne vide si la date est illisible. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** Heure locale « 09:05 » ; chaîne vide si la date est absente ou illisible. */
export function formatClockTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
