// lib/treeToFlow.ts
// ✅ browser-friendly build; no 'web-worker' resolution
import ELK from 'elkjs/lib/elk.bundled.js';
import type { Tree } from "./markmap";

export type RFNode = { id: string; data: { label: string }; position: { x: number; y: number }; width?: number; height?: number; };
export type RFEdge = { id: string; source: string; target: string };

const elk = new ELK();

export function treeToFlat(tree: Tree) {
    const nodes: RFNode[] = [];
    const edges: RFEdge[] = [];
    const size = { w: 160, h: 44 };

    const walk = (n: Tree, parent?: Tree) => {
        nodes.push({ id: n.id, data: { label: n.text }, position: { x: 0, y: 0 }, width: size.w, height: size.h });
        if (parent) edges.push({ id: `e-${parent.id}-${n.id}`, source: parent.id, target: n.id });
        n.children.forEach(c => walk(c, n));
    };
    walk(tree);
    return { nodes, edges };
}

export async function layoutNodes(nodes: RFNode[], edges: RFEdge[], algo: "radial" | "layered" = "radial") {
    const graph = {
        id: "root",
        layoutOptions: {
            "elk.algorithm": algo === "radial" ? "radial" : "layered",
            "elk.spacing.nodeNode": "40",
            "elk.layered.spacing.nodeNodeBetweenLayers": "60",
        },
        children: nodes.map(n => ({ id: n.id, width: n.width ?? 160, height: n.height ?? 44 })),
        edges: edges.map(e => ({ id: e.id, sources: [e.source], targets: [e.target] })),
    };
    const res = await elk.layout(graph as any);
    const byId = Object.fromEntries((res.children ?? []).map(c => [c.id, c]));
    return nodes.map(n => ({
        ...n,
        position: { x: byId[n.id]?.x ?? 0, y: byId[n.id]?.y ?? 0 },
    }));
}
