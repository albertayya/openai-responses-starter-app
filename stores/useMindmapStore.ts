import { create } from "zustand";

export interface MindmapNodeData {
  label: string;
  notes?: string;
}

export interface MindmapNode {
  id: string;
  position: { x: number; y: number };
  data: MindmapNodeData;
  type?: string;
}

export interface MindmapEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  type?: string;
}

interface MindmapState {
  nodes: MindmapNode[];
  edges: MindmapEdge[];
  selectedNodeId: string | null;
  addNode: (label: string, position?: { x: number; y: number }) => MindmapNode;
  addEdge: (sourceId: string, targetId: string, label?: string) => MindmapEdge | null;
  updateNodeLabel: (nodeId: string, label: string) => void;
  setSelectedNode: (nodeId: string | null) => void;
  clear: () => void;
}

const generateId = (prefix: string) => `${prefix}_${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2, 10)}`;

export const useMindmapStore = create<MindmapState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,

  addNode: (label, position) => {
    const id = generateId("node");
    const node: MindmapNode = {
      id,
      position: position || { x: 200 + Math.random() * 200, y: 150 + Math.random() * 150 },
      data: { label },
    };
    set((state) => ({ nodes: [...state.nodes, node] }));
    return node;
  },

  addEdge: (sourceId, targetId, label) => {
    if (sourceId === targetId) return null;
    const id = generateId("edge");
    const edge: MindmapEdge = { id, source: sourceId, target: targetId, label };
    set((state) => ({ edges: [...state.edges, edge] }));
    return edge;
  },

  updateNodeLabel: (nodeId, label) => {
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, label } } : n)),
    }));
  },

  setSelectedNode: (nodeId) => set({ selectedNodeId: nodeId }),

  clear: () => set({ nodes: [], edges: [], selectedNodeId: null }),
}));

export default useMindmapStore;


