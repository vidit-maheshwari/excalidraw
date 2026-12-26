import { IMAGE_MIME_TYPES } from "@excalidraw/common";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import { useApp } from "@excalidraw/excalidraw/components/App.context";
import { useUIAppState } from "@excalidraw/excalidraw/context/ui-appState";
import { getDataURL_sync } from "@excalidraw/excalidraw/data/blob";
import { useState } from "react";

import type { FileId } from "@excalidraw/element/types";

import catalog from "./architecture-icons/catalog.json";

import "./ArchitectureIcons.scss";

const MIME_TYPE = IMAGE_MIME_TYPES.svg;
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

  const insertIcon = (icon: Icon) => {
    if (viewModeEnabled) {
      return;
    }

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
      position: "center",
    });
    app.focusContainer();
  };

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
                  title={`Insert ${icon.name}`}
                  disabled={viewModeEnabled}
                  onClick={() => insertIcon(icon)}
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
