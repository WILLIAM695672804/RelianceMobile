import type { DomainName, IconName } from '@/shared/ui';

/** Domaine d'intervention proposé au client (maquette `SERVICE_CATEGORIES`). */
export interface ServiceCategory {
  slug: string;
  label: string;
  icon: IconName;
  /** Dessin hexagonal du domaine ; à défaut, `icon` est logée dans l'écrou. */
  domain?: DomainName;
}
