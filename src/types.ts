export type SourceType = 'paper' | 'thesis' | 'dataset' | 'code';

export interface Extraction {
  department: string;
  authors: string[];
  topics: string[];
  methods: string[];
  datasets: string[];
  summary: string;
}

export interface PaperDoc {
  id: string;
  title: string;
  department: string;
  sourceType: SourceType;
  summary: string;
  topics: string[];
  authors: string[];
  methods: string[];
  datasets: string[];
  rawText: string;
  embedding?: number[];
  createdAt: string;
}

export interface GraphNode {
  id: string;
  title: string;
  department: string;
  sourceType: SourceType;
  summary: string;
  topics: string[];
  authors: string[];
  methods: string[];
  datasets: string[];
  degree: number;
  color: string;
  val: number; // Node size in graph
  createdAt: string;
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
}

export interface GraphEdge {
  id: string;
  source: string | GraphNode;
  target: string | GraphNode;
  sourceId: string;
  targetId: string;
  similarity: number;
  label: string;
  isCrossDepartment: boolean;
  sourceDept?: string;
  targetDept?: string;
  sharedTopics?: string[];
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  threshold: number;
  departmentColors: Record<string, string>;
  stats: {
    totalPapers: number;
    totalEdges: number;
    crossDepartmentEdges: number;
    departmentsCount: number;
    avgSimilarity: number;
  };
}

export interface IngestRequest {
  title: string;
  department?: string;
  sourceType: SourceType;
  text: string;
}

export interface IngestResponse {
  success: boolean;
  paper: PaperDoc;
  extraction: Extraction;
  similarPapers: {
    paper: PaperDoc;
    similarity: number;
    isCrossDepartment: boolean;
    sharedTopics: string[];
  }[];
  newEdgesCount: number;
  graph?: GraphData;
  message?: string;
}
