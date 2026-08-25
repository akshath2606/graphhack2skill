import React from 'react';
import { X, Sparkles, BookOpen, User, Tag, Cpu, Database, Trash2, ArrowUpRight, Share2 } from 'lucide-react';
import { GraphData, GraphNode } from '../types';

interface PaperDetailsModalProps {
  node: GraphNode | null;
  graphData: GraphData | null;
  onClose: () => void;
  onSelectNode: (node: GraphNode) => void;
  onDeletePaper: (id: string) => void;
}

export const PaperDetailsModal: React.FC<PaperDetailsModalProps> = ({
  node,
  graphData,
  onClose,
  onSelectNode,
  onDeletePaper,
}) => {
  if (!node) return null;

  // Find all edges connected to this node
  const connectedEdges = (graphData?.edges || []).filter(
    (e) => (typeof e.source === 'object' ? e.source.id : e.source) === node.id ||
           (typeof e.target === 'object' ? e.target.id : e.target) === node.id
  );

  // Find related node objects
  const relatedPapers = connectedEdges.map((edge) => {
    const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
    const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
    const targetNodeId = sourceId === node.id ? targetId : sourceId;
    const targetNode = graphData?.nodes.find((n) => n.id === targetNodeId);
    return {
      node: targetNode,
      similarity: edge.similarity,
      isCrossDepartment: edge.isCrossDepartment,
      sharedTopics: edge.sharedTopics || [],
    };
  }).filter((item) => item.node !== undefined) as {
    node: GraphNode;
    similarity: number;
    isCrossDepartment: boolean;
    sharedTopics: string[];
  }[];

  // Sort by highest similarity
  relatedPapers.sort((a, b) => b.similarity - a.similarity);

  return (
    <div className="fixed inset-0 z-50 bg-[#020617]/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      <div
        className="bg-[#020617] rounded-2xl border border-slate-800 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-slate-200 animate-scaleUp"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-paper-title"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800/80 flex items-start justify-between gap-4 bg-slate-900/50">
          <div className="flex items-start gap-3">
            <span
              className="w-3.5 h-3.5 rounded-full mt-1 shrink-0 shadow-[0_0_8px]"
              style={{ backgroundColor: node.color, color: node.color }}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-900 text-slate-300 border border-slate-800">
                  {node.department}
                </span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 uppercase">
                  {node.sourceType}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  <strong className="text-white">{connectedEdges.length}</strong> Graph Links
                </span>
              </div>
              <h2 id="modal-paper-title" className="text-base sm:text-lg font-bold text-white leading-snug">
                {node.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs text-slate-300">
          {/* Executive Summary */}
          <div className="bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/20">
            <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Executive AI Synthesis
            </span>
            <p className="text-slate-200 text-xs leading-relaxed font-normal">
              {node.summary}
            </p>
          </div>

          {/* Authors */}
          {node.authors && node.authors.length > 0 && (
            <div className="flex items-start gap-2">
              <User className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-400 block mb-0.5">Authors & Principal Investigators:</span>
                <p className="text-slate-200 font-medium">{node.authors.join(', ')}</p>
              </div>
            </div>
          )}

          {/* Topics Badges */}
          {node.topics && node.topics.length > 0 && (
            <div>
              <span className="font-semibold text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Tag className="w-3.5 h-3.5 text-slate-500" />
                Key Research Topics:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {node.topics.map((t, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-medium"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Methods & Datasets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {node.methods && node.methods.length > 0 && (
              <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                <span className="font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  Methods & Architecture
                </span>
                <ul className="space-y-1 text-slate-400 list-disc list-inside">
                  {node.methods.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {node.datasets && node.datasets.length > 0 && (
              <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                <span className="font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  Datasets & Corpora
                </span>
                <ul className="space-y-1 text-slate-400 list-disc list-inside">
                  {node.datasets.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Connected Similar Papers in Graph */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-indigo-400" />
                Connected Research Nodes ({relatedPapers.length})
              </span>
              <span className="text-[11px] text-slate-500">
                Sorted by Vector Cosine Similarity
              </span>
            </div>

            {relatedPapers.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 text-center text-slate-400">
                No connections above current threshold ({Math.round((graphData?.threshold || 0.55) * 100)}%).
                Try lowering the similarity slider in the top bar.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {relatedPapers.map(({ node: relNode, similarity, isCrossDepartment, sharedTopics }) => (
                  <div
                    key={relNode.id}
                    onClick={() => onSelectNode(relNode)}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      isCrossDepartment
                        ? 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60'
                        : 'bg-slate-900/90 border-slate-800 hover:border-indigo-500/50'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0 shadow-[0_0_6px]"
                          style={{ backgroundColor: relNode.color, color: relNode.color }}
                        />
                        <span className="font-bold text-slate-200 truncate">
                          {relNode.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span>{relNode.department}</span>
                        {isCrossDepartment && (
                          <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" />
                            Cross-Faculty Bridge
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-white">
                        {Math.round(similarity * 100)}%
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-slate-500" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={() => {
              if (confirm(`Remove "${node.title}" from the knowledge graph?`)) {
                onDeletePaper(node.id);
                onClose();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors border border-transparent hover:border-rose-900/50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Paper
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-lg shadow-indigo-600/20"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
