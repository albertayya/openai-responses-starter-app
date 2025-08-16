// components/MarkmapIframe.tsx
"use client";

import { useMemo } from "react";
import { markdownToMarkmapData, buildMarkmapHTML } from "./markmap";

type Props = {
  markdown: string; // GPT-5's markdown-ish output
  height?: number | string; // e.g. 540 or "70vh"
  jsonOptions?: Record<string, unknown>; // Markmap JSON options (portable subset)
};

export default function MarkmapIframe({
  markdown,
  height = 540,
  jsonOptions,
}: Props) {
  const html = useMemo(() => {
    const { root, assets } = markdownToMarkmapData(markdown);
    return buildMarkmapHTML(root, assets, jsonOptions);
  }, [markdown, jsonOptions]);

  return (
    <iframe
      title="Mind Map"
      srcDoc={html}
      // allow-same-origin lets markmap load its assets inside the doc
      sandbox="allow-scripts allow-same-origin"
      style={{ width: "100%", height }}
      className="rounded-lg border shadow-sm"
    />
  );
}
