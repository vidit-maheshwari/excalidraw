import { DefaultSidebar, Sidebar } from "@excalidraw/excalidraw";
import { gridIcon } from "@excalidraw/excalidraw/components/icons";
import { lazy, Suspense } from "react";

const ICONS_TAB = "architecture-icons";
const ArchitectureIcons = lazy(() => import("./ArchitectureIcons"));

export const AppSidebar = () => (
  <DefaultSidebar className="app-sidebar">
    <DefaultSidebar.TabTriggers>
      <Sidebar.TabTrigger tab={ICONS_TAB} aria-label="Icons" title="Icons">
        {gridIcon}
      </Sidebar.TabTrigger>
    </DefaultSidebar.TabTriggers>
    <Sidebar.Tab tab={ICONS_TAB} className="architecture-icons-tab">
      <Suspense fallback={<p role="status">Loading icons…</p>}>
        <ArchitectureIcons />
      </Suspense>
    </Sidebar.Tab>
  </DefaultSidebar>
);
