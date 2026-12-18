import { openLocalPublications } from '../notebook/local-publications.ts';
import { publishMatrix, readMatrixPublications, type MatrixNote } from './matrix-reuse-data.ts';
import type { MatrixVectorDocument } from '../math-resources/data-api.ts';
import type { UUID } from '../notebook/model.ts';

export async function openMatrixPublications(name = 'kp-matrix-publications-v1') {
  const record = await openLocalPublications(name, readMatrixPublications);
  return { read: record.read, subscribe: record.subscribe, close: record.close,
    publish(owner: UUID, document: MatrixVectorDocument, note: MatrixNote, expected: number | null, withdrawn = false) {
      return record.change(current => publishMatrix(current, owner, document, note, expected, withdrawn));
    }
  };
}
