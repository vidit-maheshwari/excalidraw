import { Buffer } from "node:buffer";
import { gzipSync } from "node:zlib";

import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { detectType, load, parse } from "pele/lazy";
import { z } from "zod";

import {
  DIAGRAM_FRAGMENT,
  DIAGRAM_PATH,
  MAX_DIAGRAM_BYTES,
  MAX_DIAGRAM_EDGES,
  MAX_LINK_PAYLOAD_LENGTH,
  MAX_MERMAID_LENGTH,
  MAX_TITLE_LENGTH,
  validateMermaid,
} from "../excalidraw-app/mcp/diagram.mjs";

const inputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(MAX_TITLE_LENGTH)
    .default("Agent diagram"),
  mermaid: z
    .string()
    .trim()
    .min(1)
    .max(MAX_MERMAID_LENGTH)
    .describe(
      "Raw Mermaid source, without Markdown fences. Use simple labeled nodes and connections.",
    ),
});

/** @param {string} origin */
const createDiagramServer = (origin) => {
  const server = new McpServer({
    name: "excalidraw-diagrams",
    version: "1.0.0",
  });
  server.registerTool(
    "draw_diagram",
    {
      title: "Draw a diagram in Excalidraw",
      description:
        "Create an editable Excalidraw diagram link from Mermaid. Use flowchart for cloud and system architecture, sequenceDiagram for request flows, or classDiagram, stateDiagram, and erDiagram for data and application models. Return the link to the user.",
      inputSchema,
      outputSchema: z.object({ title: z.string(), url: z.url() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ title, mermaid }) => {
      const error = validateMermaid(mermaid);
      if (error) {
        return { isError: true, content: [{ type: "text", text: error }] };
      }

      try {
        await load(detectType(mermaid));
        parse(mermaid, {
          limit: MAX_MERMAID_LENGTH,
          maxEdges: MAX_DIAGRAM_EDGES,
        });
      } catch (error) {
        const detail =
          error instanceof Error ? error.message.slice(0, 320) : "";
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Could not parse the Mermaid diagram. ${detail}`.trim(),
            },
          ],
        };
      }

      const payload = JSON.stringify({ title, mermaid });
      const encoded = gzipSync(payload).toString("base64url");
      if (
        Buffer.byteLength(payload) > MAX_DIAGRAM_BYTES ||
        encoded.length > MAX_LINK_PAYLOAD_LENGTH
      ) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "This diagram is too large for one link. Split it into smaller diagrams.",
            },
          ],
        };
      }

      const link = new URL(DIAGRAM_PATH, origin);
      link.hash = `${DIAGRAM_FRAGMENT}${encoded}`;
      const url = link.href;
      return {
        content: [
          {
            type: "text",
            text: `Open the editable diagram in Excalidraw: ${url}`,
          },
        ],
        structuredContent: { title, url },
      };
    },
  );
  return server;
};

export default {
  /** @param {Request} request */
  fetch(request) {
    const { origin } = new URL(request.url);
    const clientOrigin = request.headers.get("origin");
    if (clientOrigin && clientOrigin !== origin) {
      return new Response("Origin not allowed", { status: 403 });
    }
    return createMcpHandler(() => createDiagramServer(origin)).fetch(request);
  },
};
