import {
  DIAGRAM_FRAGMENT,
  MAX_DIAGRAM_BYTES,
  MAX_LINK_PAYLOAD_LENGTH,
  MAX_MERMAID_LENGTH,
  MAX_TITLE_LENGTH,
  validateMermaid,
} from "./diagram.mjs";

export const readDiagram = async (browser: Window & typeof globalThis) => {
  const { hash } = browser.location;
  const encoded = hash.slice(DIAGRAM_FRAGMENT.length);
  if (
    !hash.startsWith(DIAGRAM_FRAGMENT) ||
    encoded.length > MAX_LINK_PAYLOAD_LENGTH ||
    !/^[A-Za-z0-9_-]+$/.test(encoded)
  ) {
    throw new Error("This diagram link is missing or invalid.");
  }

  const bytes = Uint8Array.from(
    browser.atob(encoded.replace(/-/g, "+").replace(/_/g, "/")),
    (character) => character.charCodeAt(0),
  );
  const reader = new browser.Blob([bytes])
    .stream()
    .pipeThrough(new browser.DecompressionStream("gzip"))
    .getReader();
  const decoder = new browser.TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let payload = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > MAX_DIAGRAM_BYTES) {
      await reader.cancel();
      throw new Error("This diagram is too large to open.");
    }
    payload += decoder.decode(value, { stream: true });
  }
  payload += decoder.decode();

  const data = JSON.parse(payload) as {
    title?: unknown;
    mermaid?: unknown;
  } | null;
  if (
    typeof data?.title !== "string" ||
    !data.title.trim() ||
    data.title.length > MAX_TITLE_LENGTH ||
    typeof data?.mermaid !== "string" ||
    data.mermaid.length > MAX_MERMAID_LENGTH
  ) {
    throw new Error("This diagram link is missing or invalid.");
  }
  const error = validateMermaid(data.mermaid);
  if (error) {
    throw new Error(error);
  }

  return { title: data.title, mermaid: data.mermaid };
};
