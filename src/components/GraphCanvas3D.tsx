import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GraphData, GraphNode, GraphEdge } from '../types';
import { Maximize2, RotateCcw, ZoomIn, ZoomOut, Eye, Sparkles, HelpCircle } from 'lucide-react';

interface GraphCanvas3DProps {
  graphData: GraphData | null;
  onSelectNode: (node: GraphNode) => void;
  selectedNode: GraphNode | null;
  highlightedNodeId?: string | null;
}

export const GraphCanvas3D: React.FC<GraphCanvas3DProps> = ({
  graphData,
  onSelectNode,
  selectedNode,
  highlightedNodeId,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [isRotating, setIsRotating] = useState(true);

  // Store Three.js references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const nodesMeshMap = useRef<Map<string, THREE.Mesh>>(new Map());
  const simulationRef = useRef<{
    positions: Map<string, THREE.Vector3>;
    velocities: Map<string, THREE.Vector3>;
  }>({
    positions: new Map(),
    velocities: new Map(),
  });

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    sceneRef.current = scene;

    // Camera Setup
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 2000);
    camera.position.set(0, 50, 320);
    cameraRef.current = camera;

    // Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight1.position.set(100, 200, 150);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x3b82f6, 1.0);
    dirLight2.position.set(-150, -100, -100);
    scene.add(dirLight2);

    // Background Star / Grid Particles
    const starGeo = new THREE.BufferGeometry();
    const starCount = 300;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPositions[i] = (Math.random() - 0.5) * 800;
      starPositions[i + 1] = (Math.random() - 0.5) * 800;
      starPositions[i + 2] = (Math.random() - 0.5) * 800;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x334155,
      size: 1.5,
      transparent: true,
      opacity: 0.4,
    });
    const starMesh = new THREE.Points(starGeo, starMat);
    scene.add(starMesh);

    // Orbit & Mouse Interaction state
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let spherical = { radius: 320, theta: 0, phi: Math.PI / 2.3 };

    const updateCameraFromSpherical = () => {
      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(0, 0, 0);
    };
    updateCameraFromSpherical();

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;

        spherical.theta -= deltaX * 0.005;
        spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi - deltaY * 0.005));
        updateCameraFromSpherical();

        previousMousePosition = { x: e.clientX, y: e.clientY };
      }

      // Raycasting for hover
      const rect = renderer.domElement.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);

      const meshes: THREE.Object3D[] = Array.from(nodesMeshMap.current.values());
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const nodeId = hit.userData.nodeId;
        const targetNode = graphData?.nodes.find((n) => n.id === nodeId);
        setHoveredNode(targetNode || null);
        container.style.cursor = 'pointer';
      } else {
        setHoveredNode(null);
        container.style.cursor = 'grab';
      }
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      spherical.radius = Math.max(80, Math.min(800, spherical.radius + e.deltaY * 0.4));
      updateCameraFromSpherical();
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);

      const meshes: THREE.Object3D[] = Array.from(nodesMeshMap.current.values());
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const nodeId = hit.userData.nodeId;
        const targetNode = graphData?.nodes.find((n) => n.id === nodeId);
        if (targetNode) {
          onSelectNode(targetNode);
        }
      }
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });
    domElement.addEventListener('click', onClick);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Slow ambient orbital rotation
      if (isRotating && !isDragging) {
        spherical.theta += 0.0012;
        updateCameraFromSpherical();
      }

      // Pulse selected / hovered nodes
      nodesMeshMap.current.forEach((mesh, id) => {
        const isSelected = selectedNode?.id === id;
        const isHovered = hoveredNode?.id === id;
        const isHighlighted = highlightedNodeId === id;

        if (isSelected || isHighlighted) {
          const scale = 1.3 + Math.sin(elapsedTime * 6) * 0.15;
          mesh.scale.set(scale, scale, scale);
        } else if (isHovered) {
          mesh.scale.set(1.25, 1.25, 1.25);
        } else {
          mesh.scale.set(1, 1, 1);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      domElement.removeEventListener('wheel', onWheel);
      domElement.removeEventListener('click', onClick);
      renderer.dispose();
    };
  }, []);

  // Update Graph Objects (Nodes, Edges, Text Badges)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !graphData) return;

    // Clear old node and edge objects (keep lights and stars)
    const toRemove: THREE.Object3D[] = [];
    scene.children.forEach((child) => {
      if (child.userData.isGraphElement) {
        toRemove.push(child);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));
    nodesMeshMap.current.clear();

    const { nodes, edges } = graphData;
    const positions = simulationRef.current.positions;

    // Compute or retrieve deterministic 3D layout positions based on semantic similarity
    const nodeCount = nodes.length;
    nodes.forEach((node, idx) => {
      if (!positions.has(node.id)) {
        // Distribute on golden ratio sphere with clustering by department
        const phi = Math.acos(-1 + (2 * idx) / Math.max(1, nodeCount));
        const theta = Math.sqrt(nodeCount * Math.PI) * phi;
        const radius = 100 + (idx % 3) * 20;

        positions.set(
          node.id,
          new THREE.Vector3(
            radius * Math.cos(theta) * Math.sin(phi),
            radius * Math.sin(theta) * Math.sin(phi),
            radius * Math.cos(phi)
          )
        );
      }
    });

    // Simple 3D Force Relaxation iteration
    for (let iter = 0; iter < 40; iter++) {
      // Repulsion between nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const posA = positions.get(nodes[i].id)!;
          const posB = positions.get(nodes[j].id)!;
          const diff = new THREE.Vector3().subVectors(posA, posB);
          const dist = diff.length() || 1;
          if (dist < 180) {
            const force = (180 - dist) * 0.05;
            diff.normalize().multiplyScalar(force);
            posA.add(diff);
            posB.sub(diff);
          }
        }
      }

      // Edge spring attraction
      edges.forEach((edge) => {
        const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
        const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
        const posA = positions.get(sourceId);
        const posB = positions.get(targetId);
        if (posA && posB) {
          const diff = new THREE.Vector3().subVectors(posB, posA);
          const dist = diff.length();
          const targetDist = 70 * (1 - edge.similarity * 0.4);
          const force = (dist - targetDist) * 0.08 * edge.similarity;
          diff.normalize().multiplyScalar(force);
          posA.add(diff);
          posB.sub(diff);
        }
      });
    }

    // Render Edges
    edges.forEach((edge) => {
      const sourceId = typeof edge.source === 'object' ? edge.source.id : edge.source;
      const targetId = typeof edge.target === 'object' ? edge.target.id : edge.target;
      const posA = positions.get(sourceId);
      const posB = positions.get(targetId);

      if (posA && posB) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([posA, posB]);
        
        const isCross = edge.isCrossDepartment;
        const edgeColor = isCross ? 0xf59e0b : 0x64748b;
        const opacity = isCross ? Math.min(0.9, 0.4 + edge.similarity * 0.5) : Math.min(0.6, 0.2 + edge.similarity * 0.3);

        const lineMat = new THREE.LineBasicMaterial({
          color: edgeColor,
          transparent: true,
          opacity: opacity,
          linewidth: isCross ? 2 : 1,
        });

        const line = new THREE.Line(lineGeo, lineMat);
        line.userData = { isGraphElement: true, edgeId: edge.id };
        scene.add(line);

        // If Cross-Department bridge, add a glowing energy mid-point node
        if (isCross) {
          const midPoint = new THREE.Vector3().addVectors(posA, posB).multiplyScalar(0.5);
          const pulseGeo = new THREE.SphereGeometry(2, 8, 8);
          const pulseMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.8,
          });
          const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
          pulseMesh.position.copy(midPoint);
          pulseMesh.userData = { isGraphElement: true };
          scene.add(pulseMesh);
        }
      }
    });

    // Render Nodes (Spheres + Glow halos)
    nodes.forEach((node) => {
      const pos = positions.get(node.id)!;
      const radius = Math.max(5, Math.min(14, node.val || 7));

      const sphereGeo = new THREE.SphereGeometry(radius, 24, 24);
      const nodeColor = new THREE.Color(node.color || '#3b82f6');

      const sphereMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        emissive: nodeColor,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.1,
      });

      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.position.copy(pos);
      mesh.userData = { isGraphElement: true, nodeId: node.id };
      scene.add(mesh);
      nodesMeshMap.current.set(node.id, mesh);

      // Outer glow aura
      const glowGeo = new THREE.SphereGeometry(radius * 1.35, 16, 16);
      const glowMat = new THREE.MeshBasicMaterial({
        color: nodeColor,
        transparent: true,
        opacity: 0.15,
        wireframe: true,
      });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      glowMesh.position.copy(pos);
      glowMesh.userData = { isGraphElement: true };
      scene.add(glowMesh);
    });
  }, [graphData]);

  // Controls Handlers
  const handleResetCamera = () => {
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 50, 320);
      cameraRef.current.lookAt(0, 0, 0);
    }
  };

  const handleZoomIn = () => {
    if (cameraRef.current) {
      cameraRef.current.position.multiplyScalar(0.85);
    }
  };

  const handleZoomOut = () => {
    if (cameraRef.current) {
      cameraRef.current.position.multiplyScalar(1.18);
    }
  };

  const stats = graphData?.stats || {
    totalPapers: graphData?.nodes.length || 0,
    totalEdges: graphData?.edges.length || 0,
    crossDepartmentEdges: (graphData?.edges || []).filter((e) => e.isCrossDepartment).length,
  };

  return (
    <div className="relative w-full h-[520px] lg:h-[620px] rounded-2xl overflow-hidden border border-slate-800/80 bg-[radial-gradient(circle_at_center,_#0f172a_0%,_#020617_100%)] shadow-2xl flex flex-col">
      {/* Accessible Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        role="region"
        aria-label="Interactive 3D force-directed knowledge graph displaying university research papers and cross-disciplinary similarity connections"
      />

      {/* Floating 3D Graph Toolbar */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5 p-1.5 rounded-xl bg-[#020617]/85 backdrop-blur-md border border-slate-800 text-slate-300 text-xs shadow-xl z-10">
        <button
          onClick={() => setIsRotating(!isRotating)}
          className={`p-2 rounded-lg transition-colors ${
            isRotating ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'hover:bg-slate-800 text-slate-400'
          }`}
          title={isRotating ? 'Pause auto-rotation' : 'Resume auto-rotation'}
          aria-label="Toggle auto rotation"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleZoomIn}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Zoom In"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleZoomOut}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Zoom Out"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleResetCamera}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Reset View"
          aria-label="Reset camera view"
        >
          <Maximize2 className="w-3.5 h-3.5" />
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
            <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
              {hoveredNode.sourceType.toUpperCase()}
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

      {/* Department Legend Bar */}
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

        <div className="hidden sm:flex items-center gap-2 text-[10px] text-slate-400 bg-[#020617]/85 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-800">
          <HelpCircle className="w-3 h-3 text-slate-500" />
          <span>Drag to orbit · Scroll to zoom · Click node to inspect</span>
        </div>
      </div>
    </div>
  );
};
