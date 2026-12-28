const RULES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[adresse]'],
  [/-?\d{1,3}\.\d{4,}/g, '[position]'],
  [/(?<![\w-])\+?\d(?:[ .-]?\d){7,13}(?![\w-])/g, '[numéro]'],
];

/** Retire adresses, positions et numéros de téléphone d'un message technique. */
export const scrubText = (text: string): string =>
  RULES.reduce((result, [pattern, mask]) => result.replace(pattern, mask), text);

/** Adresse sans ses paramètres, qui portent recherches, positions et jetons. */
export const scrubUrl = (url: string): string => scrubText(url.split(/[?#]/)[0] ?? '');

const IDENTIFIER = /\/(?:\d+|[0-9a-f]{8}-[0-9a-f-]{27,})(?=\/|$)/gi;

/** Adresse commune à tous les objets d'un même type : `/requests/:id`. */
export const routeOf = (url: string): string => scrubUrl(url).replace(IDENTIFIER, '/:id');

/** Masque sur place les attributs d'une mesure ou d'un journal. */
export function scrubAttributes(attributes: Record<string, unknown> | undefined): void {
  for (const [name, value] of Object.entries(attributes ?? {})) {
    if (/query|fragment|params/i.test(name)) delete attributes![name];
    else if (typeof value === 'string') {
      attributes![name] = /^https?:/.test(value) ? scrubUrl(value) : scrubText(value);
    }
  }
}
