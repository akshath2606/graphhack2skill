import React, { useState } from 'react';
import { Send, Sparkles, BookOpen, GraduationCap, Database, FileCode, CheckCircle2, AlertCircle, ArrowRight, Lightbulb, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { IngestRequest, IngestResponse, SourceType } from '../types';

interface IngestFormProps {
  onIngestSuccess: (response: IngestResponse) => void;
  isIngesting: boolean;
}

const TEMPLATES = [
  {
    name: 'GNNs & Protein Conformations',
    department: 'Computer Science & AI',
    sourceType: 'paper' as SourceType,
    title: 'Equivariant Spherical Graph Networks for Macro-Molecular Docking',
    text: `Abstract: Predicting macro-molecular ligand-receptor binding affinity requires learning representations that are invariant under rigid 3D rotations and translations. We develop SphereDock-GNN, an SO(3)-equivariant geometric graph convolution architecture. Trained on 120,000 co-crystallized structures from the Protein Data Bank (PDB) and BindingDB, the model achieves a Pearson correlation of 0.89 with experimental binding free energies, outperforming traditional physics-based scoring functions while executing 3 orders of magnitude faster.`
  },
  {
    name: 'Topological Brain Connectomics',
    department: 'Biotechnology & Molecular Medicine',
    sourceType: 'thesis',
    title: 'Graph-Theoretic Mapping of Neural Information Hubs in Neurodegenerative Diseases',
    text: `Abstract: Functional magnetic resonance connectomics reveals that brain networks operate as complex small-world topologies with densely interconnected hub regions. In this thesis, we apply persistent homology and spectral graph clustering to longitudinal patient scans from the ADNI dataset. We find that early amyloid deposition correlates with catastrophic disintegration of cross-hemispheric communication pathways, providing early bio-markers 4 years prior to cognitive decline.`
  },
  {
    name: 'High-Throughput Quantum Chemistry',
    department: 'Physics & Applied Mathematics',
    sourceType: 'dataset',
    title: 'QuantumMat-100K: Density Functional Theory Benchmark for High-Tc Superconductors',
    text: `Description: A curated multi-fidelity dataset containing electronic band structures, phonon dispersion curves, and Eliashberg spectral function calculations for 105,400 crystal lattices. Generated using plane-wave DFT on the NERSC supercomputing cluster. Designed to train deep graph neural networks and predict superconducting critical temperatures without requiring expensive ab-initio simulations.`
  },
  {
    name: 'Polarization in Algorithmic Feeds',
    department: 'Sociology & Network Science',
    sourceType: 'code',
    title: 'CascadeSim: Agent-Based Simulation of Echo Chambers in Recommendation Graphs',
    text: `README: CascadeSim is a stochastic network simulation toolkit modeling how collaborative filtering algorithms induce ideological segregation across complex interaction networks. Implements stochastic block models, opinion dynamics differential equations, and graph rewiring metrics to benchmark the depolarizing efficacy of bridge-recommender algorithms.`
  }
];

export const IngestForm: React.FC<IngestFormProps> = ({ onIngestSuccess, isIngesting }) => {
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('paper');
  const [text, setText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'idle' | 'loading' | 'success' | 'error'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [lastExtraction, setLastExtraction] = useState<IngestResponse | null>(null);

  const handleTemplateSelect = (template: typeof TEMPLATES[0]) => {
    setTitle(template.title);
    setDepartment(template.department);
    setSourceType(template.sourceType);
    setText(template.text);
    setStatusMessage({
      type: 'idle',
      text: `Loaded template: ${template.name}`,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setStatusMessage({ type: 'error', text: 'Please provide a title for the research material.' });
      return;
    }
    if (!text.trim() || text.trim().length < 10) {
      setStatusMessage({ type: 'error', text: 'Please enter at least 10 characters of content or abstract.' });
      return;
    }

    setStatusMessage({ type: 'loading', text: 'Analyzing text with Gemini 3.7 Flash & generating semantic embeddings...' });

    try {
      const payload: IngestRequest = {
        title: title.trim(),
        department: department.trim() || undefined,
        sourceType,
        text: text.trim(),
      };

      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to ingest paper');
      }

      setLastExtraction(data);
      setStatusMessage({
        type: 'success',
        text: `Successfully ingested "${data.paper.title}"! Created ${data.newEdgesCount} semantic connections.`,
      });

      // Trigger celebratory confetti if cross-department connections are found!
      const crossMatches = (data.similarPapers || []).filter((p: any) => p.isCrossDepartment && p.similarity >= 0.55);
      if (crossMatches.length > 0) {
        confetti({
          particleCount: 75,
          spread: 60,
          origin: { y: 0.75 },
          colors: ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'],
        });
      }

      onIngestSuccess(data);
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'An unexpected error occurred during ingestion.',
      });
    }
  };

  const resetForm = () => {
    setTitle('');
    setDepartment('');
    setText('');
    setLastExtraction(null);
    setStatusMessage({ type: 'idle', text: '' });
  };

  return (
    <div className="bg-[#020617] rounded-2xl border border-slate-800/60 shadow-2xl p-6 flex flex-col gap-6 text-slate-200">
      {/* Form Header */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Research Ingestion
          </h2>
          <span className="text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md">
            Gemini 3.7 Vectorizer
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
          Paste an abstract, thesis summary, dataset schema, or README to extract semantic entities and discover cross-disciplinary links.
        </p>
      </div>

      {/* Quick-fill Template Chips */}
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
          Quick Test Templates:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.name}
              type="button"
              onClick={() => handleTemplateSelect(tmpl)}
              className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-900/90 text-slate-300 hover:bg-indigo-950/40 hover:text-indigo-300 hover:border-indigo-500/30 border border-slate-800 transition-colors font-medium text-left"
            >
              {tmpl.name}
            </button>
          ))}
        </div>
      </div>

      {/* Ingestion Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Title Input */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="paper-title" className="text-xs font-medium text-slate-400">
            Paper Title <span className="text-rose-400">*</span>
          </label>
          <input
            id="paper-title"
            type="text"
            required
            maxLength={300}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Graph Neural Networks for Protein Conformation Prediction"
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-slate-200 placeholder:text-slate-500"
          />
        </div>

        {/* Department & Source Type Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Department (Optional / Auto-detected) */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="paper-department" className="text-xs font-medium text-slate-400 flex items-center justify-between">
              <span>Department</span>
              <span className="text-[10px] text-slate-500 font-normal">Optional (AI infers)</span>
            </label>
            <input
              id="paper-department"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science & AI"
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-slate-200 placeholder:text-slate-500"
            />
          </div>

          {/* Source Type Selector */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="paper-sourcetype" className="text-xs font-medium text-slate-400">
              Source Type <span className="text-rose-400">*</span>
            </label>
            <select
              id="paper-sourcetype"
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value as SourceType)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-slate-300"
            >
              <option value="paper">📄 Research Paper</option>
              <option value="thesis">🎓 Master / PhD Thesis</option>
              <option value="dataset">📊 Benchmark Dataset</option>
              <option value="code">💻 Source Code / README</option>
            </select>
          </div>
        </div>

        {/* Content / Abstract Area */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="paper-text" className="text-xs font-medium text-slate-400">
              Abstract / Content <span className="text-rose-400">*</span>
            </label>
            <span className="text-[10px] text-slate-500">
              {text.length} chars
            </span>
          </div>
          <textarea
            id="paper-text"
            required
            rows={5}
            maxLength={50000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the full paper abstract, thesis summary, methodology breakdown, dataset specification, or repository README..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-slate-200 placeholder:text-slate-500 font-sans leading-relaxed resize-none"
          />
        </div>

        {/* Submit Button */}
        <button
          id="btn-submit-ingest"
          type="submit"
          disabled={isIngesting || !title.trim() || !text.trim()}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 rounded-lg transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
        >
          {isIngesting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Analyzing & Embedding in Semantic Space...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Analyze & Link Graph</span>
            </>
          )}
        </button>
      </form>

      {/* Accessible Status Announcement Area */}
      <div
        id="ingest-status-region"
        aria-live="polite"
        className={`text-xs p-3.5 rounded-xl border flex items-start gap-2.5 transition-all ${
          statusMessage.type === 'loading'
            ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
            : statusMessage.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
            : statusMessage.type === 'error'
            ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
            : 'bg-slate-900/60 border-slate-800 text-slate-400'
        }`}
      >
        {statusMessage.type === 'loading' && (
          <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin shrink-0 mt-0.5" />
        )}
        {statusMessage.type === 'success' && (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        )}
        {statusMessage.type === 'error' && (
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        )}
        {statusMessage.type === 'idle' && (
          <Zap className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        )}

        <div className="flex-1">
          <p className="font-medium leading-relaxed">
            {statusMessage.text || 'Ready to analyze research abstracts with Gemini 3.7 & vector similarity.'}
          </p>
        </div>
      </div>

      {/* Live Extraction Result Preview */}
      {lastExtraction && (
        <div className="border border-indigo-500/20 rounded-xl bg-indigo-500/5 p-4 flex flex-col gap-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Latest Ingestion
            </span>
            <span className="text-[11px] font-semibold text-indigo-300 bg-indigo-500/20 px-2 py-0.5 rounded-md border border-indigo-500/30">
              {lastExtraction.extraction.department}
            </span>
          </div>

          <p className="text-xs text-slate-300 italic bg-slate-900/80 p-3 rounded-lg border border-slate-800 leading-relaxed">
            "{lastExtraction.extraction.summary}"
          </p>

          {/* Topics Chips */}
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Extracted Topics
            </span>
            <div className="flex flex-wrap gap-1.5">
              {lastExtraction.extraction.topics.map((topic, i) => (
                <span
                  key={i}
                  className="px-2.5 py-0.5 rounded-md text-[11px] bg-slate-900 border border-slate-800 text-slate-300 font-medium"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          {/* Methods & Datasets */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
              <span className="font-semibold text-slate-400 block mb-1">Methods</span>
              <ul className="text-slate-300 list-disc list-inside space-y-0.5">
                {lastExtraction.extraction.methods.slice(0, 3).map((m, i) => (
                  <li key={i} className="truncate">{m}</li>
                ))}
              </ul>
            </div>
            <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
              <span className="font-semibold text-slate-400 block mb-1">Datasets</span>
              <ul className="text-slate-300 list-disc list-inside space-y-0.5">
                {lastExtraction.extraction.datasets.slice(0, 3).map((d, i) => (
                  <li key={i} className="truncate">{d}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Cross-Disciplinary Matches */}
          {lastExtraction.similarPapers && lastExtraction.similarPapers.length > 0 && (
            <div className="mt-1 pt-3 border-t border-slate-800">
              <span className="text-xs font-bold text-slate-200 block mb-2">
                Discovered Semantic Matches ({lastExtraction.similarPapers.length})
              </span>
              <div className="space-y-2">
                {lastExtraction.similarPapers.slice(0, 3).map((item, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                      item.isCrossDepartment
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="font-semibold">{item.paper.title}</span>
                        {item.isCrossDepartment && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            <Sparkles className="w-2.5 h-2.5" />
                            Cross-Department Bridge!
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] opacity-80">{item.paper.department}</p>
                    </div>

                    <span className="shrink-0 font-bold px-2 py-0.5 rounded-md bg-slate-800 text-white text-[11px] border border-slate-700">
                      {Math.round(item.similarity * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
