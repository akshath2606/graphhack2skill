import { Extraction, SourceType } from '../types';

export const SIMILARITY_THRESHOLD = 0.55;

/**
 * Computes standard Cosine Similarity between two numerical vectors:
 * cos(theta) = (A dot B) / (||A|| * ||B||)
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) {
    return 0;
  }
  const minLen = Math.min(vecA.length, vecB.length);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < minLen; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  const similarity = dotProduct / denominator;
  return Math.max(0, Math.min(1, similarity));
}

/**
 * Check if a similarity score meets or exceeds the edge threshold
 */
export function isRelated(similarity: number, threshold: number = SIMILARITY_THRESHOLD): boolean {
  return similarity >= threshold;
}

/**
 * Deterministic pseudo-embedding generator used for testing or fallback when offline.
 * Maps words using FNV-1a hashing into high-dimensional sparse TF-IDF vectors.
 */
export function generateHeuristicEmbedding(text: string, dimensions: number = 128): number[] {
  const clean = (text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = clean.split(/\s+/).filter(w => w.length > 2);
  const vector = new Array(dimensions).fill(0);

  if (words.length === 0) {
    return vector;
  }

  const wordCounts: Record<string, number> = {};
  words.forEach(w => {
    wordCounts[w] = (wordCounts[w] || 0) + 1;
  });

  // FNV-1a Hash for each word
  Object.entries(wordCounts).forEach(([word, count]) => {
    let hash = 2166136261;
    for (let i = 0; i < word.length; i++) {
      hash ^= word.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const dim = Math.abs(hash >>> 0) % dimensions;
    const tf = 1 + Math.log(count);
    vector[dim] += tf;
  });

  // L2 Normalize
  let norm = 0;
  for (let i = 0; i < dimensions; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] = vector[i] / norm;
    }
  }

  return vector;
}

/**
 * Fallback entity extractor if model output is malformed or unavailable.
 * Uses rule-based keyword frequency, title heuristic, and regex patterns.
 */
export function fallbackEntityExtraction(
  title: string,
  text: string,
  providedDepartment?: string,
  sourceType: SourceType = 'paper'
): Extraction {
  const combined = `${title} ${text}`.toLowerCase();

  // Department heuristic guessing with word boundary precision
  let dept = providedDepartment?.trim();
  if (!dept || dept.toLowerCase() === 'unspecified' || dept.toLowerCase() === 'unknown') {
    if (/\b(quantum|physics|hamiltonian|particle|thermodynamic|photon|eigensolver|many-body|superconductor)\b/i.test(combined)) {
      dept = 'Physics & Applied Mathematics';
    } else if (/\b(protein|dna|rna|gene|cellular|biological|enzyme|crispr|interactome|kinase|proteomics)\b/i.test(combined)) {
      dept = 'Biotechnology & Molecular Medicine';
    } else if (/\b(drug|molecule|pharmacology|chemical|compound|binding affinity|chembl|zinc|docking)\b/i.test(combined)) {
      dept = 'Computational Chemistry & Pharmacology';
    } else if (/\b(social|sociology|network science|community detection|information cascade|polarization|demographic)\b/i.test(combined)) {
      dept = 'Sociology & Network Science';
    } else if (/\b(neural network|deep learning|transformer|graph neural|machine learning|algorithm|gpu)\b/i.test(combined)) {
      dept = 'Computer Science & AI';
    } else if (/\b(climate|carbon|atmosphere|ocean|ecological|biodiversity|satellite)\b/i.test(combined)) {
      dept = 'Environmental & Earth Sciences';
    } else {
      dept = 'Interdisciplinary Studies';
    }
  }

  // Extract author candidates or placeholders
  const authorsMatch = text.match(/authors?:\s*([^\n\.]+)/i);
  const authors = authorsMatch
    ? authorsMatch[1].split(/,|and/).map(a => a.trim()).filter(a => a.length > 1)
    : ['Research Laboratory Contributor'];

  // Topic extraction by term frequency and importance
  const candidateKeywords = [
    'Graph Neural Networks', 'Protein Folding', 'Transfer Learning', 'Transformer Architecture',
    'High-Throughput Screening', 'Binding Affinity', 'Community Detection', 'Information Cascades',
    'Sparse Matrix Computation', 'Quantum Simulation', 'Molecular Property Prediction',
    'Geometric Deep Learning', 'Representation Learning', 'Topological Data Analysis',
    'Cross-Disciplinary Informatics', 'Knowledge Graphs'
  ];

  const matchedTopics = candidateKeywords.filter(keyword =>
    combined.includes(keyword.toLowerCase())
  );

  if (matchedTopics.length < 3) {
    const words = combined.replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 5 && !['research', 'results', 'method', 'paper', 'thesis', 'dataset', 'study', 'presents'].includes(w));
    const counts: Record<string, number> = {};
    words.forEach(w => { counts[w] = (counts[w] || 0) + 1; });
    const topWords = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));
    matchedTopics.push(...topWords);
  }

  const topics = Array.from(new Set(matchedTopics)).slice(0, 5);
  if (topics.length === 0) {
    topics.push('Academic Research', 'Methodological Analysis', 'Empirical Study');
  }

  // Methods extraction
  const methods = ['Empirical Validation', 'Statistical Modeling'];
  if (combined.includes('neural') || combined.includes('learning')) methods.push('Deep Neural Networks');
  if (combined.includes('simulation') || combined.includes('quantum')) methods.push('Monte Carlo & Hamiltonian Simulation');
  if (combined.includes('screening') || combined.includes('assay')) methods.push('High-Throughput Assay');
  if (combined.includes('matrix') || combined.includes('eigen') || combined.includes('lanczos')) methods.push('Sparse Matrix / Lanczos Diagonalization');

  // Datasets extraction
  const datasets: string[] = [];
  if (combined.includes('pdb') || combined.includes('protein data')) datasets.push('Protein Data Bank (PDB)');
  if (combined.includes('uniprot')) datasets.push('UniProt Knowledgebase');
  if (combined.includes('snap') || combined.includes('stanford network')) datasets.push('Stanford SNAP Network Data');
  if (combined.includes('zinc') || combined.includes('chembl')) datasets.push('ChEMBL / ZINC Database');
  if (datasets.length === 0) datasets.push('Benchmark Test Suite');

  // One sentence summary
  const firstSentence = text.trim().split(/(?<=[.!?])\s+/)[0] || `${title} provides an empirical and theoretical exploration.`;
  const summary = firstSentence.length > 200 ? firstSentence.slice(0, 197) + '...' : firstSentence;

  return {
    department: dept,
    authors: authors.slice(0, 4),
    topics: topics.slice(0, 6),
    methods: methods.slice(0, 4),
    datasets: datasets.slice(0, 4),
    summary: summary
  };
}

/**
 * Parses Gemini JSON response with graceful fallback on syntax or schema errors
 */
export function parseExtractionJSON(rawJson: string, title: string, text: string, providedDept?: string): Extraction {
  try {
    let cleaned = rawJson.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const parsed = JSON.parse(cleaned);

    const department = (typeof parsed.department === 'string' && parsed.department.trim()) 
      ? parsed.department.trim() 
      : (providedDept || 'Interdisciplinary Studies');

    const authors = Array.isArray(parsed.authors) && parsed.authors.length > 0
      ? parsed.authors.map(String).filter(Boolean)
      : ['Lead Investigator'];

    const topics = Array.isArray(parsed.topics) && parsed.topics.length > 0
      ? parsed.topics.map(String).filter(Boolean)
      : ['Research Analysis'];

    const methods = Array.isArray(parsed.methods) && parsed.methods.length > 0
      ? parsed.methods.map(String).filter(Boolean)
      : ['Quantitative Analysis'];

    const datasets = Array.isArray(parsed.datasets) && parsed.datasets.length > 0
      ? parsed.datasets.map(String).filter(Boolean)
      : ['Experimental Dataset'];

    const summary = (typeof parsed.summary === 'string' && parsed.summary.trim())
      ? parsed.summary.trim()
      : `${title} explores key methodology and cross-disciplinary findings.`;

    return {
      department,
      authors: authors.slice(0, 6),
      topics: topics.slice(0, 6),
      methods: methods.slice(0, 5),
      datasets: datasets.slice(0, 5),
      summary
    };
  } catch (error) {
    return fallbackEntityExtraction(title, text, providedDept);
  }
}
