"use client";

import React, { useCallback, useMemo, useState } from "react";
import useMindmapStore from "@/stores/useMindmapStore";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Connection,
  Edge as FlowEdge,
  Node as FlowNode,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

const MindmapPage = () => {
  const { nodes, edges, addNode, addEdge } = useMindmapStore();
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<FlowNode>(
    nodes.map((n) => ({ id: n.id, position: n.position, data: { label: n.data.label }, type: n.type }))
  );
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<FlowEdge>(
    edges.map((e) => ({ id: e.id, source: e.source, target: e.target, label: e.label, type: e.type }))
  );

  // Keep local RF state in sync when store changes (simple approach for MVP)
  React.useEffect(() => {
    setRfNodes(nodes.map((n) => ({ id: n.id, position: n.position, data: { label: n.data.label }, type: n.type })));
  }, [nodes, setRfNodes]);
  React.useEffect(() => {
    setRfEdges(edges.map((e) => ({ id: e.id, source: e.source, target: e.target, label: e.label, type: e.type })));
  }, [edges, setRfEdges]);

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    addEdge(connection.source, connection.target);
  }, [addEdge]);

  const [command, setCommand] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  React.useEffect(() => {
    // Ensure a stable initial render without SSR-time randomness
    if (nodes.length === 0) {
      addNode("Goal", { x: 250, y: 80 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const runCommand = useCallback(() => {
    const text = command.trim();
    if (!text) return;
    // Very simple commands:
    // add: <label>
    // link: <sourceId> <targetId>
    const [cmd, ...rest] = text.split(" ");
    if (cmd === "add:") {
      const label = rest.join(" ").trim();
      if (label) addNode(label);
    } else if (cmd === "link:") {
      const [sourceId, targetId] = rest;
      if (sourceId && targetId) addEdge(sourceId, targetId);
    }
    setCommand("");
  }, [command, addNode, addEdge]);

  const fitViewOptions = useMemo(() => ({ padding: 0.2 }), []);

  return (
    <div className="flex flex-col h-screen">
      <div className="flex flex-col gap-2 p-2 border-b bg-white">
        <div className="flex items-center gap-2">
          <input
            className="flex-1 h-9 px-3 py-1 border rounded"
            placeholder="Add node label..."
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && newLabel.trim() && (addNode(newLabel.trim()), setNewLabel(""))}
          />
          <button
            className="h-9 px-3 border rounded bg-black text-white"
            onClick={() => newLabel.trim() && (addNode(newLabel.trim()), setNewLabel(""))}
          >
            Add node
          </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            className="flex-1 h-9 px-3 py-1 border rounded"
            placeholder="Commands: 'add: Research plan' or 'link: node_a node_b'"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runCommand()}
          />
          <button className="h-9 px-3 border rounded" onClick={runCommand}>Run</button>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            className="flex-1 min-h-12 px-3 py-2 border rounded"
            placeholder="Ask AI to expand this map (e.g., 'add subtopics for Goal' or 'suggest risks and dependencies')"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          <button
            disabled={aiBusy}
            className="h-9 px-3 border rounded bg-blue-600 text-white disabled:opacity-50"
            onClick={async () => {
              const labels = rfNodes.map((n) => ({ label: (n.data as any)?.label }));
              setAiBusy(true);
              try {
                const res = await fetch("/api/mindmap/expand", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ nodes: labels, prompt: aiPrompt }),
                });
                const json = await res.json();
                if (res.ok) {
                  // Add new nodes by label if not exists
                  const existing = new Set(rfNodes.map((n) => (n.data as any)?.label));
                  const labelToId = new Map<string, string>();
                  rfNodes.forEach((n) => labelToId.set((n.data as any)?.label, n.id));
                  for (const n of json.nodes || []) {
                    if (typeof n?.label === "string" && !existing.has(n.label)) {
                      const created = addNode(n.label);
                      existing.add(n.label);
                      labelToId.set(n.label, created.id);
                    }
                  }
                  for (const e of json.edges || []) {
                    if (typeof e?.source === "string" && typeof e?.target === "string") {
                      const sid = labelToId.get(e.source);
                      const tid = labelToId.get(e.target);
                      if (sid && tid) addEdge(sid, tid, e.label);
                    }
                  }
                } else {
                  console.error("AI error", json);
                }
              } catch (err) {
                console.error(err);
              } finally {
                setAiBusy(false);
              }
            }}
          >
            {aiBusy ? "Thinking..." : "Ask AI"}
          </button>
        </div>
      </div>
      <div className="flex-1">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
          fitViewOptions={fitViewOptions}
        >
          <Background />
          <MiniMap />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
};

export default MindmapPage;


