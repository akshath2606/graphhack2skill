import React, { useState } from 'react';
import { Search, BookOpen, User, Tag, Trash2, ArrowUpRight, Filter } from 'lucide-react';
import { GraphData, GraphNode, SourceType } from '../types';

interface PapersListProps {
  graphData: GraphData | null;
  onSelectNode: (node: GraphNode) => void;
  onDeletePaper: (id: string) => void;
}

export const PapersList: React.FC<PapersListProps> = ({
  graphData,
  onSelectNode,
  onDeletePaper,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedSourceType, setSelectedSourceType] = useState('all');

  if (!graphData) return null;

  const departments = Array.from(new Set(graphData.nodes.map((n) => n.department)));

  const filteredNodes = graphData.nodes.filter((node) => {
    const matchesSearch =
      node.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (node.authors || []).some((a) => a.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (node.topics || []).some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDept = selectedDept === 'all' || node.department === selectedDept;
    const matchesType = selectedSourceType === 'all' || node.sourceType === selectedSourceType;

    return matchesSearch && matchesDept && matchesType;
  });

  return (
    <div className="bg-[#020617] rounded-2xl border border-slate-800/60 p-6 shadow-2xl flex flex-col gap-5 text-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            University Research Repository
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Browse all ingested research publications, theses, datasets, and code repositories.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 w-fit">
          Showing <strong className="text-white">{filteredNodes.length}</strong> of {graphData.nodes.length} Items
        </span>
      </div>

      {/* Filters & Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        {/* Search */}
        <div className="relative sm:col-span-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search title, author, topic..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/50 focus:outline-none bg-slate-900 text-slate-200 placeholder:text-slate-500"
          />
        </div>

        {/* Department Filter */}
        <div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/50 focus:outline-none bg-slate-900 text-slate-300"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Source Type Filter */}
        <div>
          <select
            value={selectedSourceType}
            onChange={(e) => setSelectedSourceType(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/50 focus:outline-none bg-slate-900 text-slate-300"
          >
            <option value="all">All Source Types</option>
            <option value="paper">📄 Research Papers</option>
            <option value="thesis">🎓 Theses</option>
            <option value="dataset">📊 Datasets</option>
            <option value="code">💻 Source Code</option>
          </select>
        </div>
      </div>

      {/* Papers Grid */}
      {filteredNodes.length === 0 ? (
        <div className="p-8 text-center bg-slate-900/40 rounded-xl border border-slate-800 text-slate-400 text-xs">
          No papers match the current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredNodes.map((paper) => (
            <div
              key={paper.id}
              className="p-4 rounded-xl border border-slate-800 bg-slate-900/70 hover:border-indigo-500/50 hover:bg-slate-900 transition-all flex flex-col justify-between gap-3 group cursor-pointer shadow-md"
              onClick={() => onSelectNode(paper)}
            >
              <div>
                {/* Header info */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-[0_0_6px]"
                      style={{ backgroundColor: paper.color, color: paper.color }}
                    />
                    <span className="text-[11px] font-bold text-slate-300 truncate">
                      {paper.department}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                    {paper.sourceType}
                  </span>
                </div>

                <h3 className="font-bold text-xs text-slate-100 line-clamp-2 mb-1.5 group-hover:text-indigo-300 transition-colors leading-snug">
                  {paper.title}
                </h3>

                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed mb-2">
                  {paper.summary}
                </p>

                {/* Topics */}
                {paper.topics && paper.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {paper.topics.slice(0, 3).map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-medium"
                      >
                        {t}
                      </span>
                    ))}
                    {paper.topics.length > 3 && (
                      <span className="text-[10px] text-slate-500 self-center">
                        +{paper.topics.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-semibold text-slate-300">
                  <strong className="text-white">{paper.degree}</strong> Connections
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Remove "${paper.title}"?`)) {
                        onDeletePaper(paper.id);
                      }
                    }}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                    title="Delete paper"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <span className="text-indigo-400 font-semibold flex items-center gap-0.5">
                    Inspect <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
