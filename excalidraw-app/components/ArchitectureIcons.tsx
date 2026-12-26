import { IMAGE_MIME_TYPES } from "@excalidraw/common";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import { useApp } from "@excalidraw/excalidraw/components/App.context";
import { useUIAppState } from "@excalidraw/excalidraw/context/ui-appState";
import { getDataURL_sync } from "@excalidraw/excalidraw/data/blob";
import { useCallback, useEffect, useState } from "react";

import type { FileId } from "@excalidraw/element/types";

import catalog from "./architecture-icons/catalog.json";

import "./ArchitectureIcons.scss";

const MIME_TYPE = IMAGE_MIME_TYPES.svg;
const ICON_DRAG_TYPE = "application/x-excalidraw-architecture-icon";
const ICON_SIZE = 80;
const ALL_CATEGORIES = "All categories";

const groups = catalog.map(({ category, source, icons }) => ({
  category,
  icons: icons.map(({ key, name, keywords, width, height, svg }) => ({
    id: `architecture-icon-${source}-${key}` as FileId,
    name,
    searchText: `${category} ${name} ${keywords}`.toLowerCase(),
    width,
    height,
    dataURL: getDataURL_sync(svg, MIME_TYPE),
  })),
}));

type Icon = typeof groups[number]["icons"][number];
type InsertPosition = "center" | { clientX: number; clientY: number };

const iconsById = new Map<string, Icon>(
  groups.flatMap(({ icons }) => icons.map((icon) => [icon.id, icon])),
);

export default function ArchitectureIcons() {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const { viewModeEnabled } = useUIAppState();
  const terms = query.trim().toLowerCase().split(/\s+/);
  const results = groups
    .filter(
      (group) => category === ALL_CATEGORIES || group.category === category,
    )
    .map((group) => ({
      category: group.category,
      icons: group.icons.filter((icon) =>
        terms.every((term) => icon.searchText.includes(term)),
      ),
    }))
    .filter((group) => group.icons.length);

  const insertIcon = useCallback(
    (icon: Icon, position: InsertPosition) => {
      const scale = ICON_SIZE / Math.max(icon.width, icon.height);
      app.addElementsFromPasteOrLibrary({
        elements: convertToExcalidrawElements([
          {
            type: "image",
            x: 0,
            y: 0,
            width: icon.width * scale,
            height: icon.height * scale,
            fileId: icon.id,
            status: "pending",
          },
        ]),
        files: {
          [icon.id]: {
            id: icon.id,
            mimeType: MIME_TYPE,
            dataURL: icon.dataURL,
            created: Date.now(),
          },
        },
        position,
        keepSidebarOpen: true,
      });
      app.focusContainer();
    },
    [app],
  );

  useEffect(() => {
    const canvas = app.interactiveCanvas;
    if (!canvas || viewModeEnabled) {
      return;
    }

    const onDragOver = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes(ICON_DRAG_TYPE)) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }
    };
    const onDrop = (event: DragEvent) => {
      const id = event.dataTransfer?.getData(ICON_DRAG_TYPE);
      const icon = id ? iconsById.get(id) : undefined;
      if (!icon) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      insertIcon(icon, { clientX: event.clientX, clientY: event.clientY });
    };

    canvas.addEventListener("dragover", onDragOver);
    canvas.addEventListener("drop", onDrop);
    return () => {
      canvas.removeEventListener("dragover", onDragOver);
      canvas.removeEventListener("drop", onDrop);
    };
  }, [app, insertIcon, viewModeEnabled]);

  return (
    <div className="architecture-icons">
      <div className="architecture-icons__filters">
        <input
          type="search"
          aria-label="Search architecture icons"
          placeholder="Search architecture icons"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Icon category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option>{ALL_CATEGORIES}</option>
          {groups.map((group) => (
            <option key={group.category}>{group.category}</option>
          ))}
        </select>
      </div>
      <div className="architecture-icons__results">
        {results.length === 0 && <p role="status">No matching icons.</p>}
        {results.map((group) => (
          <section key={group.category}>
            <h3>{group.category}</h3>
            <div className="architecture-icons__grid">
              {group.icons.map((icon) => (
                <button
                  key={icon.id}
                  type="button"
                  aria-label={`Insert ${icon.name}`}
                  title={`Drag ${icon.name} onto the canvas or click to insert`}
                  disabled={viewModeEnabled}
                  draggable={!viewModeEnabled}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "copy";
                    event.dataTransfer.setData(ICON_DRAG_TYPE, icon.id);
                  }}
                  onClick={() => insertIcon(icon, "center")}
                >
                  <img
                    src={icon.dataURL}
                    alt=""
                    draggable={false}
                    loading="lazy"
                  />
                  <span>{icon.name}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
