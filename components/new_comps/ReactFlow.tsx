// components/MindMapFlow.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { mdToTree } from "./markmap";
import { treeToFlat, layoutNodes } from "./treeToFlow";

export default function MindMapFlow({ markdown }: { markdown: string }) {
  const tree = useMemo(() => mdToTree(markdown), [markdown]);
  const flat = useMemo(() => treeToFlat(tree), [tree]);

  const [nodes, setNodes, onNodesChange] = useNodesState(flat.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flat.edges);

  useEffect(() => {
    // re-run layout when markdown changes
    layoutNodes(flat.nodes, flat.edges, "radial").then(setNodes);
    setEdges(flat.edges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markdown]);
    console.log({ nodes, edges, tree, markdown });
  return (
    <div style={{ width: "100%", height: 600 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
      >
        <MiniMap />
        <Controls />
        <Background />
      </ReactFlow>
    </div>
  );
}
