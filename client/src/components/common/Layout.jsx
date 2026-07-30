/**
 * Layout
 * -------------------------------------------------
 * Main layout wrapper combining Sidebar, Navbar,
 * and the routed content area.
 *
 * – Desktop: fixed sidebar + sticky navbar + scrollable content
 * – Mobile:  overlay sidebar triggered by hamburger
 */

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarCollapsed((prev) => !prev)}
      />

      {/* Main area — offset by sidebar width */}
      <div
        className={`flex flex-col transition-all duration-300
                    ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}
      >
        {/* Navbar */}
        <Navbar onMenuToggle={() => setSidebarOpen(true)} />

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
