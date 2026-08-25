import { describe, it, expect } from 'vitest';
import {
  cosineSimilarity,
  isRelated,
  fallbackEntityExtraction,
  parseExtractionJSON,
  SIMILARITY_THRESHOLD,
  generateHeuristicEmbedding
} from './similarity';

describe('Cosine Similarity & Threshold Engine', () => {
  it('computes exact 1.0 for identical non-zero vectors', () => {
    const vecA = [0.5, 0.5, 0.5, 0.5];
    const vecB = [0.5, 0.5, 0.5, 0.5];
    const sim = cosineSimilarity(vecA, vecB);
    expect(sim).toBeCloseTo(1.0, 4);
  });

  it('computes 0.0 for orthogonal vectors', () => {
    const vecA = [1, 0, 0, 0];
    const vecB = [0, 1, 0, 0];
    const sim = cosineSimilarity(vecA, vecB);
    expect(sim).toBeCloseTo(0.0, 4);
  });

  it('handles empty or zero magnitude vectors gracefully', () => {
    expect(cosineSimilarity([], [])).toBe(0);
    expect(cosineSimilarity([0, 0, 0], [0, 0, 0])).toBe(0);
  });

  it('correctly evaluates relationship against default 0.55 threshold', () => {
    expect(isRelated(0.55)).toBe(true);
    expect(isRelated(0.72)).toBe(true);
    expect(isRelated(0.549)).toBe(false);
    expect(isRelated(0.2)).toBe(false);
  });

  it('supports custom similarity thresholding', () => {
    expect(isRelated(0.60, 0.65)).toBe(false);
    expect(isRelated(0.66, 0.65)).toBe(true);
  });
});

describe('JSON Extraction Parsing & Resilient Fallback', () => {
  it('successfully parses well-formed JSON schema output', () => {
    const validJson = JSON.stringify({
      department: 'Computer Science & AI',
      authors: ['Alice Doe', 'Bob Smith'],
      topics: ['Graph Convolution', 'Protein Folding'],
      methods: ['Message Passing Neural Networks'],
      datasets: ['PDB'],
      summary: 'A study on equivariant neural graph embeddings for biological structures.'
    });

    const result = parseExtractionJSON(validJson, 'Sample Title', 'Sample abstract text');
    expect(result.department).toBe('Computer Science & AI');
    expect(result.authors).toContain('Alice Doe');
    expect(result.topics).toContain('Graph Convolution');
    expect(result.methods).toContain('Message Passing Neural Networks');
    expect(result.summary).toContain('equivariant neural graph embeddings');
  });

  it('handles markdown code block wrapped JSON (```json ... ```)', () => {
    const rawWrapped = "```json\n" + JSON.stringify({
      department: 'Biotechnology & Molecular Medicine',
      authors: ['Dr. Watson'],
      topics: ['Interactomics'],
      methods: ['Mass Spectrometry'],
      datasets: ['BioGRID'],
      summary: 'Kinase interactome profiling.'
    }) + "\n```";

    const result = parseExtractionJSON(rawWrapped, 'Kinase Mapping', 'Bio tech research');
    expect(result.department).toBe('Biotechnology & Molecular Medicine');
    expect(result.topics).toContain('Interactomics');
  });

  it('gracefully recovers from malformed/corrupted model output using fallback entity heuristics', () => {
    const brokenJson = '{"department": "Physics", "authors": ["Incomplete... '; // Syntax error!
    const title = 'Scalable Quantum Hamiltonian Simulation in Lattice Spin Networks';
    const text = 'We develop block-Lanczos diagonalization to solve quantum many-body dynamics on sparse matrices with GPU tensor acceleration.';

    const result = parseExtractionJSON(brokenJson, title, text);
    expect(result).toBeDefined();
    expect(result.department).toBe('Physics & Applied Mathematics');
    expect(result.topics.length).toBeGreaterThan(0);
    expect(result.methods).toBeDefined();
    expect(result.summary).toBeDefined();
  });

  it('deduces appropriate university department from text keywords when unspecified', () => {
    const resBio = fallbackEntityExtraction(
      'Enzymatic Binding Affinity in Cancer Cell Receptors',
      'This paper explores protein folding mechanisms and CRISPR gene regulation.'
    );
    expect(resBio.department).toBe('Biotechnology & Molecular Medicine');

    const resSoc = fallbackEntityExtraction(
      'Polarization and Diffusion Cascades in Online Communities',
      'We study network science and sociology behavior across decentralized social graphs.'
    );
    expect(resSoc.department).toBe('Sociology & Network Science');
  });
});

describe('Heuristic Embedding Generation & Semantic Alignment', () => {
  it('generates normalized L2 unit vectors', () => {
    const embedding = generateHeuristicEmbedding('Graph neural networks for molecular biology', 128);
    expect(embedding.length).toBe(128);

    let sumSquares = 0;
    for (const val of embedding) {
      sumSquares += val * val;
    }
    expect(Math.sqrt(sumSquares)).toBeCloseTo(1.0, 3);
  });

  it('produces higher similarity for related semantic texts sharing concepts than unrelated texts', () => {
    const embGnn = generateHeuristicEmbedding('Graph neural network deep learning algorithms for protein conformation and folding prediction', 128);
    const embProtein = generateHeuristicEmbedding('Protein conformation folding dynamics and 3d structural prediction using geometric learning', 128);
    const embFinance = generateHeuristicEmbedding('Macroeconomic sovereign debt inflation yield curve central bank monetary policy interest rates', 128);

    const simRelated = cosineSimilarity(embGnn, embProtein);
    const simUnrelated = cosineSimilarity(embGnn, embFinance);

    expect(simRelated).toBeGreaterThan(simUnrelated);
  });
});
