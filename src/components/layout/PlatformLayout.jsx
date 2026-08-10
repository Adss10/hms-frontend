import { useState } from "react";
import { Outlet } from "react-router-dom";
import PlatformSidebar from "./PlatformSidebar.jsx";
import PlatformTopbar from "./PlatformTopbar.jsx";

export default function PlatformLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface">
      <PlatformSidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />

      {sidebarOpen ? (
        <div className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      ) : null}

      <div className="min-w-0 lg:ml-64">
        <PlatformTopbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="px-4 py-6 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
