import React from 'react';
import { Network, Sparkles, RefreshCw, Layers, Sliders, Database, BookOpen, Share2, Compass } from 'lucide-react';
import { GraphData } from '../types';

interface HeaderProps {
  graphData: GraphData | null;
  threshold: number;
  onThresholdChange: (newThreshold: number) => void;
  onLoadSamples: () => void;
  onResetGraph: () => void;
  activeView: '3d' | '2d' | 'matrix' | 'list';
  onViewChange: (view: '3d' | '2d' | 'matrix' | 'list') => void;
  isLoading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  graphData,
  threshold,
  onThresholdChange,
  onLoadSamples,
  onResetGraph,
  activeView,
  onViewChange,
  isLoading,
}) => {
  const stats = graphData?.stats || {
    totalPapers: 0,
    totalEdges: 0,
    crossDepartmentEdges: 0,
    departmentsCount: 0,
    avgSimilarity: 0,
  };

  return (
    <header className="border-b border-slate-800/60 bg-[#020617]/85 backdrop-blur-md sticky top-0 z-40 px-4 lg:px-8 py-3.5 shadow-2xl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Brand & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white shrink-0">
            <Network className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-white">
                UniGraph <span className="text-indigo-400 font-medium">AI</span>
              </h1>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-300 font-medium">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Vector Engine Live</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Cross-disciplinary semantic research intelligence & knowledge graph
            </p>
          </div>
        </div>

        {/* Live Metrics Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 font-medium border border-slate-800">
            <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
            <span><strong className="text-white">{stats.totalPapers}</strong> Papers</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 font-medium border border-slate-800">
            <Share2 className="w-3.5 h-3.5 text-blue-400" />
            <span><strong className="text-white">{stats.totalEdges}</strong> Links</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/30 animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span><strong>{stats.crossDepartmentEdges}</strong> Cross-Faculty</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 font-medium border border-slate-800">
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <span><strong className="text-white">{stats.departmentsCount}</strong> Depts</span>
          </div>
        </div>

        {/* Controls & Quick Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* View Mode Toggle */}
          <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-800" role="tablist" aria-label="Graph visualization view switcher">
            <button
              id="view-toggle-3d"
              onClick={() => onViewChange('3d')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                activeView === '3d'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              role="tab"
              aria-selected={activeView === '3d'}
            >
              3D Space
            </button>
            <button
              id="view-toggle-2d"
              onClick={() => onViewChange('2d')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                activeView === '2d'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              role="tab"
              aria-selected={activeView === '2d'}
            >
              2D Layout
            </button>
            <button
              id="view-toggle-matrix"
              onClick={() => onViewChange('matrix')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                activeView === 'matrix'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              role="tab"
              aria-selected={activeView === 'matrix'}
            >
              Cross-Links
            </button>
            <button
              id="view-toggle-list"
              onClick={() => onViewChange('list')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                activeView === 'list'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              role="tab"
              aria-selected={activeView === 'list'}
            >
              Library
            </button>
          </div>

          {/* Load Sample Papers */}
          <button
            id="btn-load-samples"
            onClick={onLoadSamples}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors shadow-xs"
            title="Load 5 cross-disciplinary university research papers"
          >
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Load Samples</span>
          </button>

          {/* Reset Graph */}
          <button
            id="btn-reset-graph"
            onClick={onResetGraph}
            disabled={isLoading}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-transparent hover:border-slate-700 transition-colors"
            title="Reset Knowledge Graph to initial seed"
            aria-label="Reset graph"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Secondary filter & threshold control bar */}
      <div className="max-w-7xl mx-auto mt-2.5 pt-2.5 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <label htmlFor="similarity-threshold-slider" className="font-medium text-slate-400 flex items-center gap-1.5 whitespace-nowrap">
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            Similarity Edge Threshold:
            <span className="font-semibold text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
              {Math.round(threshold * 100)}% ({threshold.toFixed(2)})
            </span>
          </label>
          <input
            id="similarity-threshold-slider"
            type="range"
            min="0.30"
            max="0.85"
            step="0.01"
            value={threshold}
            onChange={(e) => onThresholdChange(parseFloat(e.target.value))}
            className="w-32 sm:w-44 accent-indigo-500 cursor-pointer"
            aria-label="Similarity edge threshold slider"
          />
        </div>

        <div className="flex items-center gap-4 text-slate-500 text-[11px] overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block"></span>
            Node size = Connection Degree
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-amber-400 inline-block"></span>
            Gold Edge = Cross-Department Synergy
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-slate-600 inline-block"></span>
            Grey Edge = Intra-Department
          </span>
        </div>
      </div>
    </header>
  );
};
