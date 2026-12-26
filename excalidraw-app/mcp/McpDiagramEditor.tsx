import {
  Excalidraw,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import { MERMAID_TO_EXCALIDRAW_CONFIG } from "@excalidraw/excalidraw/mermaid";
import { useEffect, useRef, useState } from "react";

import type { ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";

import { AppSidebar } from "../components/AppSidebar";

import { MAX_DIAGRAM_EDGES, MAX_MERMAID_LENGTH } from "./diagram.mjs";
import { readDiagram } from "./readDiagram";

type DiagramResult =
  | { requestId: number; title: string; scene: ExcalidrawInitialDataState }
  | { error: string };

export default function McpDiagramEditor() {
  const container = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<DiagramResult | null>(null);

  useEffect(() => {
    const browser = container.current?.ownerDocument.defaultView;
    if (!browser) {
      return;
    }

    let latestRequest = 0;
    const load = async () => {
      const requestId = ++latestRequest;
      setResult(null);
      try {
        const { title, mermaid } = await readDiagram(browser);
        const { parseMermaidToExcalidraw } = await import(
          "@excalidraw/mermaid-to-excalidraw"
        );
        if (requestId !== latestRequest) {
          return;
        }
        const { elements, files } = await parseMermaidToExcalidraw(mermaid, {
          ...MERMAID_TO_EXCALIDRAW_CONFIG,
          maxEdges: MAX_DIAGRAM_EDGES,
          maxTextSize: MAX_MERMAID_LENGTH,
        });
        if (!elements.length) {
          throw new Error("No shapes were found in this diagram.");
        }
        if (requestId === latestRequest) {
          setResult({
            requestId,
            title,
            scene: {
              elements: convertToExcalidrawElements(elements),
              files,
              scrollToContent: true,
            },
          });
        }
      } catch (error) {
        if (requestId === latestRequest) {
          setResult({
            error:
              error instanceof Error
                ? error.message
                : "The diagram could not be opened.",
          });
        }
      }
    };

    browser.addEventListener("hashchange", load);
    void load();
    return () => {
      latestRequest++;
      browser.removeEventListener("hashchange", load);
    };
  }, []);

  return (
    <div ref={container} style={{ height: "100%" }}>
      {result && "scene" in result ? (
        <Excalidraw
          key={result.requestId}
          initialData={result.scene}
          name={result.title}
          autoFocus
        >
          <AppSidebar />
        </Excalidraw>
      ) : (
        <main className="mcp-diagram-status">
          {result ? (
            <>
              <p role="alert">Could not open the diagram. {result.error}</p>
              <a href="/">Open your whiteboard</a>
            </>
          ) : (
            <p role="status">Opening diagram…</p>
          )}
        </main>
      )}
    </div>
  );
}
