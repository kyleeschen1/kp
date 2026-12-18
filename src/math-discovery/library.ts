import { mathCapabilityCatalog, type MathCapabilityMetadata } from './catalog.ts';
import type { Row } from '../editor-rows/model.ts';

export interface MathLibraryEntry {
  readonly id: string;
  readonly kind: 'reference' | 'capability';
  readonly title: string;
  readonly description: string;
  readonly family: string;
  readonly topics: readonly string[];
  readonly requirements: readonly string[];
  readonly href: string;
  readonly source: string;
}

// Metadata only: finding a reference must not instantiate its domain or player.
// The static reference page remains usable without JavaScript; a conformance
// test checks that its seven links and questions agree with this search corpus.
export const mathReferenceCatalog: readonly MathLibraryEntry[] = [
  { id: 'reference.matrix', kind: 'reference', title: 'How does a matrix move a vector?', family: 'matrix-vector',
    description: 'Weight each column by an input coordinate, then add. Follow the same contributions in the equation and the graph.',
    topics: ['columns', 'signed contributions', 'linear transformation', 'cancellation', 'equation', 'graph'], requirements: ['2×2 matrix and R2 vector; finite decimal inputs from −10 to 10'],
    href: '/experiments/matrix-reference/?geometry=1', source: 'src/math-resources/model.ts' },
  { id: 'reference.projection', kind: 'reference', title: 'How much of one vector points along another?', family: 'vector-pair',
    description: 'Separate the parallel component from the perpendicular remainder. Try an opposite direction or an orthogonal pair.',
    topics: ['inner product', 'projection', 'perpendicularity', 'orthogonal', 'dot product', 'graph'], requirements: ['Integer R2 vector pair; zero direction has no defined projection'],
    href: '/experiments/inner-product-projection/', source: 'experiments/inner-product-projection/index.html' },
  { id: 'reference.composition', kind: 'reference', title: 'Why does the order of transformations matter?', family: 'matrix-pair',
    description: 'Compare two ordered maps and their effect on signed area. A collapsed shape makes the singular case visible.',
    topics: ['composition', 'determinant', 'orientation', 'collapse', 'area', 'graph'], requirements: ['Two integer 2×2 matrices'],
    href: '/experiments/composition-area/', source: 'experiments/composition-area/index.html' },
  { id: 'reference.quadratic', kind: 'reference', title: 'What does each form of a quadratic reveal?', family: 'quadratic',
    description: 'Read coefficients, a vertex and real roots as different descriptions of the same curve. Edit the coefficients in the notebook.',
    topics: ['polynomial', 'expanded', 'vertex', 'real roots', 'factored', 'equation', 'graph'], requirements: ['Complete quadratic coefficients; only real factored forms where supported'],
    href: '/experiments/fraction-notebook/?notebook=quadratic', source: 'content/notebooks/math-object-exemplar.json' },
  { id: 'reference.trig', kind: 'reference', title: 'Where do sine and cosine come from?', family: 'circle',
    description: 'Follow one point around the unit circle. Its coordinates trace the function views, with signs changing by quadrant.',
    topics: ['circle', 'coordinates', 'periodicity', 'trigonometry', 'angle', 'graph'], requirements: ['Unit-circle reference with linked sine and cosine views'],
    href: '/experiments/circle-trig/', source: 'experiments/circle-trig/index.html' },
  { id: 'reference.accumulation', kind: 'reference', title: 'Why can area accumulate to zero?', family: 'polynomial',
    description: 'Track signed contributions and their total. Compare the integral with geometric area, then reverse the bounds.',
    topics: ['polynomial integrals', 'cancellation', 'antiderivatives', 'area', 'graph'], requirements: ['Supported polynomial accumulation reference; not arbitrary integration'],
    href: '/experiments/polynomial-accumulation/', source: 'experiments/polynomial-accumulation/index.html' },
  { id: 'reference.section', kind: 'reference', title: 'What remains when we fix one coordinate?', family: 'surface',
    description: 'Inspect a saddle’s section head-on, then return to space. Explore the opposite-plane question and come back to your saved view.',
    topics: ['saddle', 'section plane', '3D', '2D', 'surface', 'graph'], requirements: ['Saddle surface and supported coordinate-plane sections'],
    href: '/experiments/saddle-section-reference/', source: 'experiments/saddle-section-reference/index.html' }
];
const capabilityHosts = {
  'matrix-vector': 'matrix', quadratic: 'quadratic', 'vector-pair': 'projection', 'matrix-pair': 'composition'
} as const satisfies Record<MathCapabilityMetadata['family'], string>;

export function notebookHost(family: string) {
  for (const [key, host] of Object.entries(capabilityHosts)) if (family === key) return host;
  return undefined;
}
export const mathLibraryCatalog: readonly MathLibraryEntry[] = Object.freeze([
  ...mathReferenceCatalog,
  ...mathCapabilityCatalog.map(metadata => ({
    id: metadata.id, kind: 'capability' as const, title: metadata.example, description: metadata.example,
    family: metadata.family, topics: [metadata.operation, ...metadata.accepts], requirements: metadata.requirements,
    href: `/experiments/fraction-notebook/?notebook=${capabilityHosts[metadata.family]}`,
    source: 'src/math-discovery/catalog.ts'
  }))
]);
export function mathLibraryRows(): readonly Row<MathLibraryEntry>[] {
  return mathLibraryCatalog.map(entry => ({ id: entry.id, resource: entry, actions: ['inspect'],
    facets: { kind: [entry.kind], family: [entry.family] }, fields: {
      title: { text: entry.title, display: 'primary', search: 'fuzzy' },
      kind: { text: entry.kind === 'reference' ? 'Explanation' : 'Capability · requires selection', display: 'annotation', search: 'none' },
      family: { text: entry.family, display: 'secondary', search: 'fuzzy' },
      topics: { text: entry.topics.join(' '), display: 'hidden', search: 'fuzzy', label: 'Topics' },
      requirements: { text: entry.requirements.join(' · '), display: 'hidden', search: 'fuzzy', label: 'Requires' },
      id: { text: entry.id, display: 'hidden', search: 'literal', label: 'Command' }
    } }));
}
