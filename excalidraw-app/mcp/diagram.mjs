export const MCP_PATH = "/api/mcp";
export const DIAGRAM_PATH = "/mcp-diagram";
export const DIAGRAM_FRAGMENT = "#diagram=";
export const MAX_TITLE_LENGTH = 120;
export const MAX_MERMAID_LENGTH = 12_000;
export const MAX_DIAGRAM_EDGES = 180;
export const MAX_DIAGRAM_BYTES = 64_000;
export const MAX_LINK_PAYLOAD_LENGTH = 12_000;

/** @param {string} definition */
export const validateMermaid = (definition) => {
  if (
    !/^(?:(?:%%[^\r\n]*\r?\n)\s*)*(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram)\b/.test(
      definition,
    )
  ) {
    return "Start with a Mermaid flowchart, graph, sequenceDiagram, classDiagram, stateDiagram, or erDiagram.";
  }
  if (
    /%%\s*\{|(?:^|[;\r\n])\s*(?:click|links?|callback)\s+|<\/?[a-z][^>]*>|\b(?:img|image)\s*:/i.test(
      definition,
    )
  ) {
    return "Use diagram text and shapes. Remove custom directives, links, callbacks, HTML, and external images.";
  }
  return null;
};
