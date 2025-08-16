// components/MarkmapIframe.tsx
"use client";

import React, { useMemo, useRef, useEffect } from "react";
import { markdownToMarkmapData, buildMarkmapHTML } from "./markmap";

type Props = {
  markdown: string; // GPT-5's markdown-ish output
  height?: number | string; // e.g. 540 or "70vh"
  jsonOptions?: Record<string, unknown>; // Markmap JSON options (portable subset)
};

const MarkmapIframe = ({ markdown, height = 540, jsonOptions }: Props) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastMarkdownRef = useRef<string>("");

  const html = useMemo(() => {
    if (!markdown || markdown === lastMarkdownRef.current) {
      return null;
    }

    try {
      const { root, assets } = markdownToMarkmapData(markdown, 50);
      return buildMarkmapHTML(root, assets, jsonOptions);
    } catch (error) {
      console.error("Error generating markmap HTML:", error);
      return null;
    }
  }, [markdown, jsonOptions]);

  useEffect(() => {
    if (html && iframeRef.current && markdown !== lastMarkdownRef.current) {
      // Only update if the content actually changed
      const iframe = iframeRef.current;

      // Use a small delay to prevent rapid updates during streaming
      const timeoutId = setTimeout(() => {
        if (iframe.contentDocument) {
          iframe.contentDocument.open();
          iframe.contentDocument.write(html);
          iframe.contentDocument.close();
        } else {
          // Fallback to srcDoc if contentDocument is not available
          iframe.srcdoc = html;
        }
        lastMarkdownRef.current = markdown;
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [html, markdown]);

  // Initial load with empty content to prevent flickering
  const initialHtml = useMemo(() => {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { 
              margin: 0; 
              padding: 20px; 
              font-family: system-ui, -apple-system, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              background: #f9f9f9;
            }
            .loading {
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="loading">Loading mind map...</div>
        </body>
      </html>
    `;
  }, []);

  return (
    <iframe
      ref={iframeRef}
      title="Mind Map"
      srcDoc={initialHtml}
      sandbox="allow-scripts allow-same-origin"
      style={{ width: "100%", height }}
      className="rounded-lg border shadow-sm"
    />
  );
};

export default React.memo(MarkmapIframe);