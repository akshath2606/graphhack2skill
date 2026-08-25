import React, { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { IngestForm } from './components/IngestForm';
import { GraphCanvas3D } from './components/GraphCanvas3D';
import { GraphCanvas2D } from './components/GraphCanvas2D';
import { PaperDetailsModal } from './components/PaperDetailsModal';
import { CrossDisciplineMatrix } from './components/CrossDisciplineMatrix';
import { PapersList } from './components/PapersList';
import { GraphData, GraphNode, IngestResponse } from './types';
import { SIMILARITY_THRESHOLD } from './lib/similarity';
import { Sparkles, Network, Layers, ShieldCheck, Compass, Info } from 'lucide-react';

export default function App() {
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [threshold, setThreshold] = useState<number>(SIMILARITY_THRESHOLD);
  const [activeView, setActiveView] = useState<'3d' | '2d' | 'matrix' | 'list'>('3d');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isIngesting, setIsIngesting] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Fetch graph data from backend
  const fetchGraph = async (customThreshold?: number) => {
    setIsLoading(true);
    try {
      const th = customThreshold !== undefined ? customThreshold : threshold;
      const res = await fetch(`/api/graph?threshold=${th}`);
      if (!res.ok) throw new Error('Failed to fetch graph data');
      const data: GraphData = await res.json();
      setGraphData(data);
    } catch (err) {
      console.error('Error fetching knowledge graph:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGraph();
  }, []);

  // Handle threshold change with debounce
  const handleThresholdChange = (newThreshold: number) => {
    setThreshold(newThreshold);
    fetchGraph(newThreshold);
  };

  // Ingestion callback
  const handleIngestSuccess = (response: IngestResponse) => {
    setIsIngesting(false);
    if (response.graph) {
      setGraphData(response.graph);
    } else {
      fetchGraph();
    }
    // Highlight the newly created node
    setHighlightedNodeId(response.paper.id);
    setBannerNotice(
      `🎉 Ingested "${response.paper.title}" into ${response.paper.department}. Found ${response.newEdgesCount} semantic connections!`
    );
    setTimeout(() => setBannerNotice(null), 8000);
  };

  // Load Seed Samples
  const handleLoadSamples = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      if (data.graph) {
        setGraphData(data.graph);
      } else {
        fetchGraph();
      }
      setBannerNotice('Loaded 5 sample research papers across Computer Science, Biotechnology, Sociology, Physics, and Chemistry!');
      setTimeout(() => setBannerNotice(null), 6000);
    } catch (err) {
      console.error('Error loading samples:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset Graph
  const handleResetGraph = async () => {
    if (!confirm('Reset graph back to default seed state?')) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (data.graph) {
        setGraphData(data.graph);
      } else {
        fetchGraph();
      }
      setSelectedNode(null);
    } catch (err) {
      console.error('Error resetting graph:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete paper
  const handleDeletePaper = async (id: string) => {
    try {
      const res = await fetch(`/api/paper/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.graph) {
        setGraphData(data.graph);
      } else {
        fetchGraph();
      }
      if (selectedNode?.id === id) {
        setSelectedNode(null);
      }
    } catch (err) {
      console.error('Error deleting paper:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Application Header */}
      <Header
        graphData={graphData}
        threshold={threshold}
        onThresholdChange={handleThresholdChange}
        onLoadSamples={handleLoadSamples}
        onResetGraph={handleResetGraph}
        activeView={activeView}
        onViewChange={setActiveView}
        isLoading={isLoading}
      />

      {/* Cross-Disciplinary Success Banner */}
      {bannerNotice && (
        <div className="bg-gradient-to-r from-indigo-900/90 via-indigo-600/90 to-blue-600/90 border-y border-indigo-500/30 text-white text-xs font-semibold py-2.5 px-4 shadow-lg text-center flex items-center justify-center gap-2 animate-fadeIn backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-indigo-300 animate-spin" />
          <span>{bannerNotice}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto p-4 sm:p-6 flex-1 flex flex-col gap-6">
        {/* Two-Column Layout on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Ingest Form & Discovery Panel (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <IngestForm onIngestSuccess={handleIngestSuccess} isIngesting={isIngesting} />
          </div>

          {/* Right Column: Dynamic Graph Views / Matrix / Library (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* View container */}
            {activeView === '3d' && (
              <GraphCanvas3D
                graphData={graphData}
                onSelectNode={(node) => setSelectedNode(node)}
                selectedNode={selectedNode}
                highlightedNodeId={highlightedNodeId}
              />
            )}

            {activeView === '2d' && (
              <GraphCanvas2D
                graphData={graphData}
                onSelectNode={(node) => setSelectedNode(node)}
                selectedNode={selectedNode}
                highlightedNodeId={highlightedNodeId}
              />
            )}

            {activeView === 'matrix' && (
              <CrossDisciplineMatrix
                graphData={graphData}
                onSelectNode={(node) => setSelectedNode(node)}
              />
            )}

            {activeView === 'list' && (
              <PapersList
                graphData={graphData}
                onSelectNode={(node) => setSelectedNode(node)}
                onDeletePaper={handleDeletePaper}
              />
            )}

            {/* Explanatory Info Card */}
            <div className="bg-slate-900/70 backdrop-blur-sm rounded-xl border border-slate-800/80 p-4 text-xs text-slate-400 flex items-start gap-3 shadow-lg">
              <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-200 block mb-0.5">How Cross-Disciplinary Semantic Matching Works</strong>
                <p className="leading-relaxed text-slate-400">
                  Every ingested research material is processed through <strong className="text-slate-300">Gemini 3.7 Flash</strong> for entity extraction and transformed into dense vector embeddings. We run cosine similarity across all stored university research to surface <strong className="text-amber-400">cross-department breakthroughs</strong> (marked with gold links) that traditional keyword searches miss.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Selected Paper Details Slide-over / Modal */}
      <PaperDetailsModal
        node={selectedNode}
        graphData={graphData}
        onClose={() => setSelectedNode(null)}
        onSelectNode={(node) => setSelectedNode(node)}
        onDeletePaper={handleDeletePaper}
      />

      {/* Sleek Footer */}
      <footer className="h-8 bg-slate-900/50 border-t border-slate-800/50 flex items-center px-6 lg:px-8 justify-between text-[10px] text-slate-500 uppercase tracking-[0.2em] font-medium">
        <div>Deployment: University Research Network</div>
        <div className="hidden sm:block">Status: Vector KNN Search (Gemini 3.7 Embeddings)</div>
        <div>Engine: Live</div>
      </footer>
    </div>
  );
}
