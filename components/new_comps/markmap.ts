// lib/markmap.ts
import { Transformer } from "markmap-lib";
import { fillTemplate } from "markmap-render";

const transformer = new Transformer();

// --- helpers -------------------------------------------------

function truncateLabel(s: string, n = 50) {
    const t = (s ?? "").trim();
    return t.length <= n ? t : t.slice(0, n - 1) + "…";
}

/**
 * Unwrap ```markdown ... ``` (or any ``` ... ```) block if present.
 * Prefers the first fenced block that actually contains headings.
 */
function unwrapFencedMarkdown(src: string): string {
    const fences = [...src.matchAll(/```(?:markdown|md)?\s*([\s\S]*?)```/gi)];
    for (const m of fences) {
        const inner = (m[1] ?? "").trim();
        if (/^#{1,6}\s/m.test(inner)) return inner;
    }
    // If no useful fence, return original
    return src;
}

/**
 * Normalize LLM output into Markmap-friendly Markdown.
 * - unwraps code fences
 * - removes preface before the first heading
 * - ensures there is at least one H1
 * - (optional) truncates heading labels to 20 chars
 */
export function normalizeToMarkmapMarkdown(md: string, maxNodes: number = 50): string {
    let s = (md ?? "").trim();

    // 1) unwrap ```...``` if the LLM returned a fenced block
    s = unwrapFencedMarkdown(s);

    // 2) drop any prose before the first actual heading
    const firstHeadingIdx = s.search(/^#{1,6}\s/m);
    if (firstHeadingIdx > 0) s = s.slice(firstHeadingIdx);

    // 3) ensure there is a root H1 so Markmap has a root node
    if (!/^#\s/m.test(s)) s = `# Mind Map\n\n${s}`;

    // 4) limit the number of nodes to prevent performance issues
    const lines = s.split("\n");
    const headingLines: string[] = [];
    const otherLines: string[] = [];
    let nodeCount = 0;

    for (const line of lines) {
        const isHeading = /^#{1,6}\s/.test(line);
        if (isHeading) {
            if (nodeCount < maxNodes) {
                headingLines.push(line);
                nodeCount++;
            }
        } else {
            otherLines.push(line);
        }
    }

    // Combine headings with non-heading content
    s = [...headingLines, ...otherLines].join("\n");

    // 5) enforce short labels if you asked the model for ≤50 chars
    s = s
        .split("\n")
        .map((line) => {
            const m = line.match(/^(#{1,6}\s+)(.*)$/);
            return m ? `${m[1]}${truncateLabel(m[2], 50)}` : line;
        })
        .join("\n");

    return s;
}

// --- conversion + render -------------------------------------

export function markdownToMarkmapData(markdown: string, maxNodes: number = 50) {
    const normalized = normalizeToMarkmapMarkdown(markdown, maxNodes);
    const { root, features } = transformer.transform(normalized);
    const assets = transformer.getUsedAssets(features);
    return { root, assets };
}

export function buildMarkmapHTML(
    root: any,
    assets: { styles: any[]; scripts: any[] },
    jsonOptions?: Record<string, unknown>
) {
    return fillTemplate(root, assets, { jsonOptions });
}



// components/new_comps/mdTree.ts
export type Tree = { id: string; text: string; children: Tree[] };

/** Pick the fenced block that actually contains headings, else return full text */
function unwrapBestFenced(src: string) {
    const s = src.replace(/\r\n/g, "\n").replace(/\uFEFF/g, "").replace(/\u00A0/g, " "); // BOM & NBSP
    const fenceRe = /(^|\n)(`{3,}|~{3,})([a-zA-Z0-9_-]+)?[^\n]*\n([\s\S]*?)\n\2/gm;
    let best: { text: string; count: number } | null = null;

    for (const m of s.matchAll(fenceRe) as any) {
        const inner = String(m[4] ?? "").trim();
        const count = (inner.match(/^\s{0,3}(?:> ?)?#{1,6}\s+/gm) || []).length;
        if (count > 0 && (!best || count > best.count)) best = { text: inner, count };
    }
    return best ? best.text : s;
}

/** Normalize to heading-only markdown for mindmap */
function normalize(md: string) {
    let s = (md ?? "").trim();
    if (!s) return "# Mind Map";

    // unwrap the best fenced block if present
    s = unwrapBestFenced(s);

    // strip YAML front-matter
    s = s.replace(/^---\n[\s\S]*?\n---\n?/, "");

    // drop anything before the first heading (tolerate spaces or '>')
    const firstIdx = s.search(/^\s{0,3}(?:> ?)?#{1,6}\s+/m);
    if (firstIdx > 0) s = s.slice(firstIdx);

    // convert headings that are inside blockquotes to normal headings
    s = s.replace(/^\s{0,3}>\s+(#{1,6}\s+)/gm, "$1");

    // if still no headings, make one
    if (!/^\s{0,3}#{1,6}\s+/m.test(s)) s = `# Mind Map\n\n${s}`;

    return s.trim();
}

export function mdToTree(md: string): Tree {
    const text = normalize(md);
    const lines = text.split("\n");

    const root: Tree = { id: "root", text: "Mind Map", children: [] };
    const stack: Array<{ depth: number; node: Tree }> = [{ depth: 0, node: root }];

    let id = 0;
    for (const raw of lines) {
        const line = raw.replace(/\s+$/, ""); // trim right
        // allow up to 3 spaces + optional '>' + ### heading
        const m = line.match(/^\s{0,3}(?:> ?)?(#{1,6})\s+(.+?)\s*$/);
        if (!m) continue;

        const depth = m[1].length; // 1..6
        const label = m[2];

        const node: Tree = { id: `n${id++}`, text: label, children: [] };

        while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
        stack[stack.length - 1].node.children.push(node);
        stack.push({ depth, node });
    }

    // Promote a single H1 as the root label
    const hasH1 = root.children.some(c => true); // not strictly needed; tree built already
    if (root.children.length === 1) {
        const only = root.children[0];
        return { id: "root", text: only.text, children: only.children };
    }
    return root;
}
