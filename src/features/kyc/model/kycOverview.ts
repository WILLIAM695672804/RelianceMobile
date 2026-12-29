import { KYC_DOCUMENT_TYPES, type KycDocument, type KycDocumentType } from '../schemas/kycSchemas';

export type KycItemStatus = 'missing' | 'pending' | 'approved' | 'rejected';

export interface KycItem {
  type: KycDocumentType;
  status: KycItemStatus;
  rejectionReason: string | null;
  document: KycDocument | null;
}

const createdAt = (document: KycDocument) =>
  document.created_at ? Date.parse(document.created_at) : 0;

const decidedAt = (document: KycDocument) =>
  document.updated_at ? Date.parse(document.updated_at) : createdAt(document);

/** Fichiers à considérer : ceux déposés depuis le dernier refus auquel il a été répondu. */
function currentFiles(files: readonly KycDocument[]): KycDocument[] {
  const answered = files
    .filter(
      (file) =>
        file.status === 'rejected' && files.some((other) => createdAt(other) > decidedAt(file)),
    )
    .map(decidedAt);
  const since = Math.max(-Infinity, ...answered);
  return files
    .filter((file) => createdAt(file) > since)
    .sort((a, b) => createdAt(b) - createdAt(a));
}

/**
 * Synthèse par justificatif attendu, selon la règle du serveur (`KycDocument::overview`). Une pièce
 * peut compter deux fichiers (recto, verso) : un seul refus la refuse, jusqu'à un nouveau dépôt.
 * Un statut absent ou inconnu vaut « en attente » ; les types non suivis sont ignorés.
 */
export function buildKycOverview(documents: readonly KycDocument[]): KycItem[] {
  return KYC_DOCUMENT_TYPES.map((type) => {
    const files = currentFiles(documents.filter((document) => document.type === type));
    const latest = files[0];
    if (!latest) return { type, status: 'missing', rejectionReason: null, document: null };
    const rejected = files.find((file) => file.status === 'rejected');
    if (rejected) {
      return {
        type,
        status: 'rejected',
        rejectionReason: rejected.rejection_reason ?? null,
        document: rejected,
      };
    }
    const approved = files.every((file) => file.status === 'approved');
    return {
      type,
      status: approved ? 'approved' : 'pending',
      rejectionReason: null,
      document: latest,
    };
  });
}

/** Vrai lorsqu'aucune pièce ne manque ni n'est refusée : le parcours peut se poursuivre. */
export function allSubmitted(documents: readonly KycDocument[]): boolean {
  return buildKycOverview(documents).every(
    (item) => item.status === 'pending' || item.status === 'approved',
  );
}
