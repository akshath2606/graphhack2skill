import React, { useEffect, useRef, useState } from 'react';
import { GraphData, GraphNode, GraphEdge } from '../types';
import { ZoomIn, ZoomOut, RotateCcw, Move, Sparkles } from 'lucide-react';

interface GraphCanvas2DProps {
  graphData: GraphData | null;
  onSelectNode: (node: GraphNode) => void;
  selectedNode: GraphNode | null;
  highlightedNodeId?: string | null;
}

interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export const GraphCanvas2D: React.FC<GraphCanvas2DProps> = ({
  graphData,
  onSelectNode,
  selectedNode,
  highlightedNodeId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const simNodesRef = useRef<SimNode[]>([]);
  const isDraggingRef = useRef(false);
  const dragNodeRef = useRef<SimNode | null>(null);
  const lastMousePosRef = useRef({ x: 0, y: 0 });

  // Initialize and update simulation positions
  useEffect(() => {
    if (!graphData) return;

    const existingMap = new Map<string, SimNode>(simNodesRef.current.map((n) => [n.id, n]));
    const width = containerRef.current?.clientWidth || 700;
    const height = containerRef.current?.clientHeight || 550;
    const center = { x: width / 2, y: height / 2 };

    const newSimNodes: SimNode[] = graphData.nodes.map((node, i) => {
      const existing = existingMap.get(node.id);
      if (existing) {
        return {
          ...node,
          x: existing.x,
          y: existing.y,
          vx: existing.vx * 0.5,
          vy: existing.vy * 0.5,
        };
      }
      // Position around center
      const angle = (i / graphData.nodes.length) * 2 * Math.PI;
      const dist = 120 + (i % 3) * 40;
      return {
        ...node,
        x: center.x + Math.cos(angle) * dist + (Math.random() - 0.5) * 40,
        y: center.y + Math.sin(angle) * dist + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
      };
    });

    simNodesRef.current = newSimNodes;
  }, [graphData]);

  // Main 2D Canvas Physics and Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const nodes = simNodesRef.current;
      const edges = graphData?.edges || [];

      // Physics Relaxation Step
      const center = { x: width / 2, y: height / 2 };

      // 1. Center gravity
      nodes.forEach((n) => {
        if (dragNodeRef.current === n) return;
        n.vx += (center.x - n.x) * 0.0005;
        n.vy += (center.y - n.y) * 0.0005;
      });

      // 2. Node repulsion
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const minDist = 110;
          if (dist < minDist) {
            const force = ((minDist - dist) / dist) * 0.08;
            if (dragNodeRef.current !== a) {
              a.vx -= dx * force;
              a.vy -= dy * force;
            }
            if (dragNodeRef.current !== b) {
              b.vx += dx * force;
              b.vy += dy * force;
            }
          }
        }
      }

      // 3. Edge spring attraction
      edges.forEach((edge) => {
        const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
        const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
        const a = nodes.find((n) => n.id === sourceId);
        const b = nodes.find((n) => n.id === targetId);

        if (a && b) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const targetDist = 120 * (1 - edge.similarity * 0.5);
          const force = ((dist - targetDist) / dist) * 0.04 * edge.similarity;

          if (dragNodeRef.current !== a) {
            a.vx += dx * force;
            a.vy += dy * force;
          }
          if (dragNodeRef.current !== b) {
            b.vx += dx * force;
            b.vy += dy * force;
          }
        }
      });

      // 4. Velocity damping & position update
      nodes.forEach((n) => {
        if (dragNodeRef.current === n) return;
        n.vx *= 0.85;
        n.vy *= 0.85;
        n.x += n.vx;
        n.y += n.vy;

        // Bound to canvas
        n.x = Math.max(30, Math.min(width - 30, n.x));
        n.y = Math.max(30, Math.min(height - 30, n.y));
      });

      // Clear Canvas
      ctx.clearRect(0, 0, width, height);

      // Save transform
      ctx.save();
      ctx.translate(offset.x, offset.y);
      ctx.scale(scale, scale);

      // Draw Edges
      edges.forEach((edge) => {
        const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
        const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
        const a = nodes.find((n) => n.id === sourceId);
        const b = nodes.find((n) => n.id === targetId);

        if (a && b) {
          const isCross = edge.isCrossDepartment;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);

          if (isCross) {
            ctx.strokeStyle = `rgba(245, 158, 11, ${Math.min(0.9, 0.4 + edge.similarity * 0.5)})`;
            ctx.lineWidth = 2.5;
          } else {
            ctx.strokeStyle = `rgba(148, 163, 184, ${Math.min(0.6, 0.2 + edge.similarity * 0.3)})`;
            ctx.lineWidth = 1.2;
          }
          ctx.stroke();

          // Draw Similarity Badge on Midpoint for Cross-department edges
          if (isCross || edge.similarity >= 0.7) {
            const midX = (a.x + b.x) / 2;
            const midY = (a.y + b.y) / 2;

            ctx.fillStyle = isCross ? 'rgba(69, 26, 3, 0.9)' : 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = isCross ? '#f59e0b' : '#475569';
            ctx.lineWidth = 1;

            const text = `${Math.round(edge.similarity * 100)}%`;
            ctx.font = 'bold 9px sans-serif';
            const metrics = ctx.measureText(text);
            const pad = 3;

            ctx.beginPath();
            ctx.roundRect(
              midX - metrics.width / 2 - pad,
              midY - 6 - pad,
              metrics.width + pad * 2,
              12 + pad,
              4
            );
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isCross ? '#fde68a' : '#cbd5e1';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, midX, midY);
          }
        }
      });

      // Draw Nodes
      nodes.forEach((node) => {
        const radius = Math.max(7, Math.min(18, node.val || 9));
        const isSelected = selectedNode?.id === node.id;
        const isHovered = hoveredNode?.id === node.id;
        const isHighlighted = highlightedNodeId === node.id;

        // Outer aura
        if (isSelected || isHighlighted || isHovered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius + 7, 0, Math.PI * 2);
          ctx.fillStyle = isSelected
            ? 'rgba(59, 130, 246, 0.25)'
            : isHighlighted
            ? 'rgba(245, 158, 11, 0.3)'
            : 'rgba(255, 255, 255, 0.15)';
          ctx.fill();
        }

        // Node Circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = node.color || '#3b82f6';
        ctx.fill();

        ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = isSelected ? 3 : 1.5;
        ctx.stroke();

        // Node Title Label
        ctx.font = '500 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        const label = node.title.length > 22 ? node.title.slice(0, 20) + '...' : node.title;

        // Text background for readability
        const textMetrics = ctx.measureText(label);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.roundRect(
          node.x - textMetrics.width / 2 - 3,
          node.y + radius + 3,
          textMetrics.width + 6,
          13,
          3
        );
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.fillText(label, node.x, node.y + radius + 4);
      });

      ctx.restore();
      animationFrame = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [graphData, selectedNode, hoveredNode, highlightedNodeId, scale, offset]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth;
        canvasRef.current.height = containerRef.current.clientHeight;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Mouse Interaction handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = (e.clientX - rect.left - offset.x) / scale;
    const mouseY = (e.clientY - rect.top - offset.y) / scale;

    const hit = simNodesRef.current.find((node) => {
      const r = Math.max(8, node.val || 9);
      const dx = node.x - mouseX;
      const dy = node.y - mouseY;
      return dx * dx + dy * dy <= r * r * 1.5;
    });

    if (hit) {
      dragNodeRef.current = hit;
    } else {
      isDraggingRef.current = true;
    }
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = (e.clientX - rect.left - offset.x) / scale;
    const mouseY = (e.clientY - rect.top - offset.y) / scale;

    if (dragNodeRef.current) {
      dragNodeRef.current.x = mouseX;
      dragNodeRef.current.y = mouseY;
      dragNodeRef.current.vx = 0;
      dragNodeRef.current.vy = 0;
    } else if (isDraggingRef.current) {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;
      setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    } else {
      const hit = simNodesRef.current.find((node) => {
        const r = Math.max(8, node.val || 9);
        const dx = node.x - mouseX;
        const dy = node.y - mouseY;
        return dx * dx + dy * dy <= r * r * 1.5;
      });
      setHoveredNode(hit || null);
    }
  };

  const handleMouseUp = () => {
    dragNodeRef.current = null;
    isDraggingRef.current = false;
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = (e.clientX - rect.left - offset.x) / scale;
    const mouseY = (e.clientY - rect.top - offset.y) / scale;

    const hit = simNodesRef.current.find((node) => {
      const r = Math.max(8, node.val || 9);
      const dx = node.x - mouseX;
      const dy = node.y - mouseY;
      return dx * dx + dy * dy <= r * r * 1.5;
    });

    if (hit) {
      onSelectNode(hit);
    }
  };

  const stats = graphData?.stats || {
    totalPapers: graphData?.nodes.length || 0,
    totalEdges: graphData?.edges.length || 0,
    crossDepartmentEdges: (graphData?.edges || []).filter((e) => e.isCrossDepartment).length,
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[520px] lg:h-[620px] rounded-2xl overflow-hidden border border-slate-800/80 bg-[radial-gradient(circle_at_center,_#0f172a_0%,_#020617_100%)] shadow-2xl flex flex-col"
    >
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleClick}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        role="region"
        aria-label="2D interactive force-directed graph with draggable research nodes and similarity links"
      />

      {/* Floating Toolbar */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5 p-1.5 rounded-xl bg-[#020617]/85 backdrop-blur-md border border-slate-800 text-slate-300 text-xs shadow-xl z-10">
        <button
          onClick={() => setScale((s) => Math.min(2.5, s * 1.2))}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Zoom In"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => setScale((s) => Math.max(0.4, s * 0.8))}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Zoom Out"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => {
            setScale(1);
            setOffset({ x: 0, y: 0 });
          }}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Reset View"
          aria-label="Reset view"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Floating Metrics HUD (Bottom-Left) */}
      <div className="absolute bottom-16 sm:bottom-16 left-4 flex gap-2 pointer-events-none z-10">
        <div className="px-3.5 py-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-800 rounded-lg shadow-lg">
          <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Active Papers</div>
          <div className="text-base sm:text-lg font-bold text-white leading-tight">{stats.totalPapers}</div>
        </div>
        <div className="px-3.5 py-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-800 rounded-lg shadow-lg">
          <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Semantic Edges</div>
          <div className="text-base sm:text-lg font-bold text-white leading-tight">{stats.totalEdges}</div>
        </div>
        <div className="px-3.5 py-1.5 bg-indigo-500/10 backdrop-blur-md border border-indigo-500/30 rounded-lg shadow-lg">
          <div className="text-[10px] text-indigo-400 uppercase font-bold tracking-tighter">Cross-Dept Leads</div>
          <div className="text-base sm:text-lg font-bold text-indigo-300 leading-tight">{stats.crossDepartmentEdges}</div>
        </div>
      </div>

      {/* Hover Info Tooltip */}
      {hoveredNode && (
        <div className="absolute top-16 left-4 max-w-sm p-3.5 rounded-xl bg-[#020617]/95 backdrop-blur-md border border-slate-800 text-white text-xs shadow-2xl pointer-events-none animate-fadeIn z-20">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 shadow-[0_0_8px_#60a5fa]"
              style={{ backgroundColor: hoveredNode.color }}
            />
            <span className="font-semibold text-slate-300 text-[11px] truncate">
              {hoveredNode.department}
            </span>
          </div>

          <h3 className="font-bold text-slate-100 line-clamp-2 text-xs mb-1">
            {hoveredNode.title}
          </h3>
          <p className="text-[11px] text-slate-400 line-clamp-2 mb-2">
            {hoveredNode.summary}
          </p>
          <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-800 text-slate-400">
            <span><strong>{hoveredNode.degree}</strong> Semantic Links</span>
            <span className="text-indigo-400 font-medium">Click to inspect</span>
          </div>
        </div>
      )}

      {/* Bottom Legend */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        <div className="p-2.5 rounded-xl bg-[#020617]/85 backdrop-blur-md border border-slate-800 text-slate-300 text-[11px] max-w-2xl overflow-x-auto pointer-events-auto flex items-center gap-3 shadow-xl">
          <span className="font-semibold text-white whitespace-nowrap flex items-center gap-1 text-[11px]">
            <Sparkles className="w-3 h-3 text-indigo-400" />
            Departments:
          </span>
          <div className="flex items-center gap-3 flex-nowrap whitespace-nowrap">
            {graphData &&
              Object.entries(graphData.departmentColors || {}).map(([dept, color]) => (
                <div key={dept} className="flex items-center gap-1.5 text-[10px] text-slate-300">
                  <span
                    className="w-2 h-2 rounded-full inline-block shrink-0 shadow-[0_0_6px]"
                    style={{ backgroundColor: color, color: color }}
                  />
                  <span>{dept.split('&')[0].trim()}</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
