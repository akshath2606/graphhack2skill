import { GraphData, GraphEdge, GraphNode, PaperDoc } from '../src/types';
import { SAMPLE_PAPERS } from '../src/lib/sampleData';
import { cosineSimilarity, generateHeuristicEmbedding, SIMILARITY_THRESHOLD } from '../src/lib/similarity';
import { generateEmbedding } from './geminiService';

// Department color palette with high contrast and accessibility
export const DEPARTMENT_COLORS: Record<string, string> = {
  'Computer Science & AI': '#3B82F6', // Vibrant Blue
  'Biotechnology & Molecular Medicine': '#10B981', // Emerald Green
  'Sociology & Network Science': '#F59E0B', // Amber Gold
  'Physics & Applied Mathematics': '#8B5CF6', // Purple
  'Computational Chemistry & Pharmacology': '#EC4899', // Pink / Rose
  'Environmental & Earth Sciences': '#06B6D4', // Cyan
  'Electrical & Mechanical Engineering': '#F97316', // Orange
  'Economics & Financial Analytics': '#14B8A6', // Teal
  'Interdisciplinary Studies': '#6366F1', // Indigo
};

export function getDepartmentColor(dept: string): string {
  if (DEPARTMENT_COLORS[dept]) return DEPARTMENT_COLORS[dept];
  
  // Deterministic color assignment for new departments
  const defaultColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899',
    '#06B6D4', '#F97316', '#14B8A6', '#6366F1', '#84CC16', '#A855F7'
  ];
  let hash = 0;
  for (let i = 0; i < dept.length; i++) {
    hash = dept.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % defaultColors.length;
  return defaultColors[index];
}

class GraphStore {
  private papers: Map<string, PaperDoc> = new Map();
  private isInitialized = false;

  constructor() {
    this.initDefaultSeed();
  }

  public async initDefaultSeed() {
    if (this.isInitialized && this.papers.size > 0) return;

    for (let i = 0; i < SAMPLE_PAPERS.length; i++) {
      const sample = SAMPLE_PAPERS[i];
      const id = `paper_seed_${i + 1}`;
      const embedding = generateHeuristicEmbedding(`${sample.title} ${sample.rawText}`, 128);
      
      const doc: PaperDoc = {
        ...sample,
        id,
        embedding,
        createdAt: new Date(Date.now() - (SAMPLE_PAPERS.length - i) * 3600000).toISOString(),
      };
      this.papers.set(id, doc);
    }
    this.isInitialized = true;
    console.log(`[GraphStore] Initialized with ${this.papers.size} seed papers.`);
  }

  public async seedWithRealEmbeddings() {
    this.papers.clear();
    for (let i = 0; i < SAMPLE_PAPERS.length; i++) {
      const sample = SAMPLE_PAPERS[i];
      const id = `paper_seed_${i + 1}`;
      let embedding: number[];
      try {
        embedding = await generateEmbedding(sample.rawText, sample.title);
      } catch {
        embedding = generateHeuristicEmbedding(`${sample.title} ${sample.rawText}`, 128);
      }

      const doc: PaperDoc = {
        ...sample,
        id,
        embedding,
        createdAt: new Date(Date.now() - (SAMPLE_PAPERS.length - i) * 3600000).toISOString(),
      };
      this.papers.set(id, doc);
    }
    return this.getGraphData();
  }

  public async addPaper(paper: Omit<PaperDoc, 'id' | 'createdAt'>): Promise<{
    paper: PaperDoc;
    similarPapers: {
      paper: PaperDoc;
      similarity: number;
      isCrossDepartment: boolean;
      sharedTopics: string[];
    }[];
    newEdgesCount: number;
  }> {
    const id = `paper_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const createdAt = new Date().toISOString();

    const fullDoc: PaperDoc = {
      ...paper,
      id,
      createdAt,
    };

    // Calculate similarity against all existing papers
    const similarPapers: {
      paper: PaperDoc;
      similarity: number;
      isCrossDepartment: boolean;
      sharedTopics: string[];
    }[] = [];

    let newEdgesCount = 0;

    for (const existing of this.papers.values()) {
      const sim = (fullDoc.embedding && existing.embedding)
        ? cosineSimilarity(fullDoc.embedding, existing.embedding)
        : 0;

      // Shared topics intersection
      const shared = (fullDoc.topics || []).filter(t => 
        (existing.topics || []).some(et => et.toLowerCase() === t.toLowerCase())
      );

      // Boost similarity if they share explicit academic topics
      const topicBoost = Math.min(0.2, shared.length * 0.05);
      const finalSim = Math.min(0.99, Number((sim + topicBoost).toFixed(3)));

      const isCross = fullDoc.department !== existing.department;

      similarPapers.push({
        paper: existing,
        similarity: finalSim,
        isCrossDepartment: isCross,
        sharedTopics: shared,
      });

      if (finalSim >= SIMILARITY_THRESHOLD) {
        newEdgesCount++;
      }
    }

    // Sort by similarity descending
    similarPapers.sort((a, b) => b.similarity - a.similarity);

    this.papers.set(id, fullDoc);

    return {
      paper: fullDoc,
      similarPapers,
      newEdgesCount,
    };
  }

  public getPaper(id: string): PaperDoc | undefined {
    return this.papers.get(id);
  }

  public deletePaper(id: string): boolean {
    return this.papers.delete(id);
  }

  public getAllPapers(): PaperDoc[] {
    return Array.from(this.papers.values());
  }

  public getGraphData(threshold: number = SIMILARITY_THRESHOLD): GraphData {
    const allPapers = Array.from(this.papers.values());
    const edges: GraphEdge[] = [];
    const degreeMap: Record<string, number> = {};

    allPapers.forEach(p => { degreeMap[p.id] = 0; });

    let crossDepartmentEdges = 0;
    let similaritySum = 0;

    // Generate pairwise similarity edges
    for (let i = 0; i < allPapers.length; i++) {
      for (let j = i + 1; j < allPapers.length; j++) {
        const paperA = allPapers[i];
        const paperB = allPapers[j];

        const baseSim = (paperA.embedding && paperB.embedding)
          ? cosineSimilarity(paperA.embedding, paperB.embedding)
          : 0;

        const shared = (paperA.topics || []).filter(t => 
          (paperB.topics || []).some(et => et.toLowerCase() === t.toLowerCase())
        );
        const topicBoost = Math.min(0.2, shared.length * 0.05);
        const similarity = Math.min(0.99, Number((baseSim + topicBoost).toFixed(3)));

        if (similarity >= threshold) {
          const isCross = paperA.department !== paperB.department;
          if (isCross) crossDepartmentEdges++;
          similaritySum += similarity;

          edges.push({
            id: `edge_${paperA.id}_${paperB.id}`,
            source: paperA.id,
            target: paperB.id,
            sourceId: paperA.id,
            targetId: paperB.id,
            similarity,
            label: `${Math.round(similarity * 100)}% Match`,
            isCrossDepartment: isCross,
            sourceDept: paperA.department,
            targetDept: paperB.department,
            sharedTopics: shared,
          });

          degreeMap[paperA.id] = (degreeMap[paperA.id] || 0) + 1;
          degreeMap[paperB.id] = (degreeMap[paperB.id] || 0) + 1;
        }
      }
    }

    // Build graph nodes
    const nodes: GraphNode[] = allPapers.map(paper => {
      const degree = degreeMap[paper.id] || 0;
      return {
        id: paper.id,
        title: paper.title,
        department: paper.department,
        sourceType: paper.sourceType,
        summary: paper.summary,
        topics: paper.topics,
        authors: paper.authors,
        methods: paper.methods,
        datasets: paper.datasets,
        degree,
        color: getDepartmentColor(paper.department),
        // Size scale according to degree connections
        val: Math.max(4, Math.min(18, 5 + degree * 2.5)),
        createdAt: paper.createdAt,
      };
    });

    const departmentsSet = new Set(allPapers.map(p => p.department));
    const deptColors: Record<string, string> = {};
    departmentsSet.forEach(d => {
      deptColors[d] = getDepartmentColor(d);
    });

    return {
      nodes,
      edges,
      threshold,
      departmentColors: deptColors,
      stats: {
        totalPapers: nodes.length,
        totalEdges: edges.length,
        crossDepartmentEdges,
        departmentsCount: departmentsSet.size,
        avgSimilarity: edges.length > 0 ? Number((similaritySum / edges.length).toFixed(2)) : 0,
      },
    };
  }

  public resetToSample() {
    this.papers.clear();
    this.initDefaultSeed();
    return this.getGraphData();
  }
}

export const graphStore = new GraphStore();
