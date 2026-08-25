import React, { useState } from 'react';
import { Sparkles, ArrowRight, BookOpen, Layers, Lightbulb, Users, ExternalLink } from 'lucide-react';
import { GraphData, GraphNode } from '../types';

interface CrossDisciplineMatrixProps {
  graphData: GraphData | null;
  onSelectNode: (node: GraphNode) => void;
}

export const CrossDisciplineMatrix: React.FC<CrossDisciplineMatrixProps> = ({
  graphData,
  onSelectNode,
}) => {
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('all');

  if (!graphData) return null;

  const crossEdges = graphData.edges.filter((e) => e.isCrossDepartment);
  const nodesMap = new Map<string, GraphNode>(graphData.nodes.map((n) => [n.id, n]));

  const departments = Array.from(new Set(graphData.nodes.map((n) => n.department)));

  const filteredCrossEdges = crossEdges.filter((edge) => {
    if (selectedDeptFilter === 'all') return true;
    const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
    const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
    const sourceNode = nodesMap.get(sourceId);
    const targetNode = nodesMap.get(targetId);
    return sourceNode?.department === selectedDeptFilter || targetNode?.department === selectedDeptFilter;
  });

  return (
    <div className="bg-[#020617] rounded-2xl border border-slate-800/60 p-6 shadow-2xl flex flex-col gap-6 text-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Cross-Faculty Research Bridges
            </h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300">
              {crossEdges.length} Discovered
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Surfacing hidden methodology and conceptual overlaps across separate university faculties.
          </p>
        </div>

        {/* Filter by Department */}
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="filter-dept-cross" className="font-semibold text-slate-400">
            Filter:
          </label>
          <select
            id="filter-dept-cross"
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Departments ({crossEdges.length})</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Cross-Disciplinary Opportunities List */}
      {filteredCrossEdges.length === 0 ? (
        <div className="p-8 rounded-xl bg-slate-900/40 border border-slate-800 text-center text-slate-400 text-xs">
          <Layers className="w-8 h-8 mx-auto text-slate-600 mb-2" />
          <p className="font-semibold text-slate-300">No cross-department bridges found for this filter.</p>
          <p className="text-slate-500 mt-1">Try lowering the similarity threshold or ingesting new cross-discipline papers.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredCrossEdges.map((edge) => {
            const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
            const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
            const sourceNode = nodesMap.get(sourceId);
            const targetNode = nodesMap.get(targetId);

            if (!sourceNode || !targetNode) return null;

            return (
              <div
                key={edge.id}
                className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5 hover:border-amber-500/40 shadow-lg transition-all flex flex-col gap-3.5"
              >
                {/* Score & Bridge Title */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cross-Faculty Academic Synergy</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-white font-bold text-xs">
                    {Math.round(edge.similarity * 100)}% Vector Match
                  </span>
                </div>

                {/* The Two Connected Works */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  {/* Paper 1 */}
                  <div
                    onClick={() => onSelectNode(sourceNode)}
                    className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shadow-[0_0_6px]"
                        style={{ backgroundColor: sourceNode.color, color: sourceNode.color }}
                      />
                      <span className="text-[11px] font-bold text-slate-300 truncate">
                        {sourceNode.department}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-100 text-xs line-clamp-2 leading-snug">
                      {sourceNode.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                      {sourceNode.authors.join(', ')}
                    </p>
                  </div>

                  {/* Paper 2 */}
                  <div
                    onClick={() => onSelectNode(targetNode)}
                    className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shadow-[0_0_6px]"
                        style={{ backgroundColor: targetNode.color, color: targetNode.color }}
                      />
                      <span className="text-[11px] font-bold text-slate-300 truncate">
                        {targetNode.department}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-100 text-xs line-clamp-2 leading-snug">
                      {targetNode.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                      {targetNode.authors.join(', ')}
                    </p>
                  </div>
                </div>

                {/* Common Conceptual Ground */}
                {edge.sharedTopics && edge.sharedTopics.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px]">
                    <span className="font-semibold text-slate-400 flex items-center gap-1">
                      <Lightbulb className="w-3 h-3 text-amber-400" />
                      Shared Academic Topics:
                    </span>
                    {edge.sharedTopics.map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
