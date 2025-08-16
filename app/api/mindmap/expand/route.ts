import { MODEL } from "@/config/constants";
import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(request: Request) {
  try {
    const { nodes, prompt } = await request.json();

    const current = Array.isArray(nodes)
      ? nodes
          .slice(0, 50)
          .map((n: any) => `- ${n.label}`)
          .join("\n")
      : "";

    const system = `You are helping expand a mind map for tasks and goals. Return STRICT JSON only with this shape:\n{\n  "nodes": [{ "label": string }],\n  "edges": [{ "source": string, "target": string, "label"?: string }]\n}\n- Use node labels (strings) for edge endpoints.\n- Propose up to 5 highly relevant nodes.\n- Keep labels short (<= 6 words).`;

    const user = `Current nodes (labels):\n${current || "(none)"}\n\nUser intent: ${prompt || "expand the map"}`;

    const openai = new OpenAI();
    const resp = await openai.responses.create({
      model: MODEL,
      input: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    // Try to read plain text output
    // Prefer convenience if available, else assemble from items
    let text = (resp as any).output_text as string | undefined;
    if (!text) {
      try {
        const pieces = (resp as any).output || [];
        const first = pieces.find((p: any) => p?.content?.[0]?.type === "output_text");
        text = first?.content?.[0]?.text;
      } catch {}
    }

    if (!text) {
      return NextResponse.json({ error: "No output" }, { status: 500 });
    }

    // Best effort to parse JSON
    let result: any = {};
    try {
      result = JSON.parse(text);
    } catch (e) {
      // Try to extract JSON block
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        result = JSON.parse(match[0]);
      } else {
        return NextResponse.json({ error: "Malformed output", raw: text }, { status: 500 });
      }
    }

    const nodesOut = Array.isArray(result.nodes) ? result.nodes : [];
    const edgesOut = Array.isArray(result.edges) ? result.edges : [];

    return NextResponse.json({ nodes: nodesOut, edges: edgesOut });
  } catch (error: any) {
    const message = error?.message || "Unknown error";
    const status = message.includes("401") || message.includes("Incorrect API key") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}


