// lib/markmap.ts
import { Transformer } from "markmap-lib";
import { fillTemplate } from "markmap-render";

const transformer = new Transformer();

// --- helpers -------------------------------------------------

function truncateLabel(s: string, n = 20) {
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
export function normalizeToMarkmapMarkdown(md: string): string {
    let s = (md ?? "").trim();

    // 1) unwrap ```...``` if the LLM returned a fenced block
    s = unwrapFencedMarkdown(s);

    // 2) drop any prose before the first actual heading
    const firstHeadingIdx = s.search(/^#{1,6}\s/m);
    if (firstHeadingIdx > 0) s = s.slice(firstHeadingIdx);

    // 3) ensure there is a root H1 so Markmap has a root node
    if (!/^#\s/m.test(s)) s = `# Mind Map\n\n${s}`;

    // 4) enforce short labels if you asked the model for ≤20 chars
    s = s
        .split("\n")
        .map((line) => {
            const m = line.match(/^(#{1,6}\s+)(.*)$/);
            return m ? `${m[1]}${truncateLabel(m[2], 20)}` : line;
        })
        .join("\n");

    return s;
}

// --- conversion + render -------------------------------------

export function markdownToMarkmapData(markdown: string) {
    const normalized = normalizeToMarkmapMarkdown(markdown);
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
