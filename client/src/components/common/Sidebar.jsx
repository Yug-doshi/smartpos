/**
 * Sidebar
 * -------------------------------------------------
 * Collapsible sidebar navigation with role-based menu
 * filtering, active route detection, and mobile overlay.
 *
 * Props:
 *   isOpen       – mobile overlay visible
 *   isCollapsed  – narrow mode (80px vs 256px)
 *   onClose      – close mobile overlay
 *   onToggle     – toggle collapsed state
 */

import { NavLink, useLocation } from 'react-router-dom';
import {
  FiHome,
  FiShoppingCart,
  FiPackage,
  FiGrid,
  FiBox,
  FiUsers,
  FiUserCheck,
  FiTruck,
  FiDollarSign,
  FiBarChart2,
  FiCpu,
  FiChevronsLeft,
  FiChevronsRight,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

/* ---- Menu definition ---- */
const menuItems = [
  {
    label: 'Dashboard',
    path: '/',
    icon: FiHome,
    roles: ['super_admin', 'business_owner', 'store_manager', 'cashier', 'inventory_manager', 'accountant'],
  },
  {
    label: 'POS / Billing',
    path: '/pos',
    icon: FiShoppingCart,
    roles: ['super_admin', 'business_owner', 'store_manager', 'cashier'],
  },
  {
    label: 'Products',
    path: '/products',
    icon: FiPackage,
    roles: ['super_admin', 'business_owner', 'store_manager', 'inventory_manager'],
  },
  {
    label: 'Categories',
    path: '/categories',
    icon: FiGrid,
    roles: ['super_admin', 'business_owner', 'store_manager'],
  },
  {
    label: 'Inventory',
    path: '/inventory',
    icon: FiBox,
    roles: ['super_admin', 'business_owner', 'store_manager', 'inventory_manager'],
  },
  {
    label: 'Customers',
    path: '/customers',
    icon: FiUsers,
    roles: ['super_admin', 'business_owner', 'store_manager', 'cashier', 'inventory_manager', 'accountant'],
  },
  {
    label: 'Employees',
    path: '/employees',
    icon: FiUserCheck,
    roles: ['super_admin', 'business_owner', 'store_manager'],
  },
  {
    label: 'Suppliers',
    path: '/suppliers',
    icon: FiTruck,
    roles: ['super_admin', 'business_owner', 'store_manager', 'inventory_manager'],
  },
  {
    label: 'Expenses',
    path: '/expenses',
    icon: FiDollarSign,
    roles: ['super_admin', 'business_owner', 'store_manager', 'accountant'],
  },
  {
    label: 'Reports',
    path: '/reports',
    icon: FiBarChart2,
    roles: ['super_admin', 'business_owner', 'store_manager', 'accountant'],
  },
  {
    label: 'AI Analytics',
    path: '/ai-analytics',
    icon: FiCpu,
    roles: ['super_admin', 'business_owner', 'store_manager'],
  },
];

export default function Sidebar({ isOpen, isCollapsed, onClose, onToggle }) {
  const { user } = useAuth();
  const location = useLocation();
  const userRole = user?.role || '';

  /** Filter menu items by user role */
  const visibleItems = menuItems.filter((item) =>
    item.roles.includes(userRole)
  );

  /** Check if a path is currently active */
  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  /* ---- Sidebar content (shared between desktop & mobile) ---- */
  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* ---- Brand / Logo ---- */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-surface-200 dark:border-surface-700
                      flex-shrink-0">
        <div className="flex items-center justify-center h-9 w-9 rounded-lg
                        bg-gradient-primary text-white text-lg font-bold flex-shrink-0">
          🏪
        </div>
        {!isCollapsed && (
          <div className="animate-fade-in">
            <h1 className="text-base font-bold text-surface-900 dark:text-white leading-tight">
              Smart POS
            </h1>
            <p className="text-[10px] text-surface-400 dark:text-surface-500 font-medium tracking-wider uppercase">
              Cloud System
            </p>
          </div>
        )}
      </div>

      {/* ---- Menu Items ---- */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => onClose?.()}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg
                         text-sm font-medium transition-all duration-200 relative
                ${active
                  ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                  : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-900 dark:hover:text-surface-200'
                }`}
            >
              {/* Active indicator bar */}
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1
                                 rounded-r-full bg-primary-600 dark:bg-primary-500" />
              )}

              <Icon
                className={`h-5 w-5 flex-shrink-0 transition-colors
                  ${active
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-surface-400 dark:text-surface-500 group-hover:text-surface-600 dark:group-hover:text-surface-300'
                  }`}
              />

              {!isCollapsed && (
                <span className="animate-fade-in truncate">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* ---- Collapse Toggle (desktop only) ---- */}
      <div className="hidden lg:flex items-center justify-center px-3 py-4
                      border-t border-surface-200 dark:border-surface-700 flex-shrink-0">
        <button
          onClick={onToggle}
          className="p-2 rounded-lg text-surface-400 hover:text-surface-600
                     dark:hover:text-surface-300 hover:bg-surface-100
                     dark:hover:bg-surface-800 transition-colors w-full
                     flex items-center justify-center gap-2"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <FiChevronsRight className="h-5 w-5" />
          ) : (
            <>
              <FiChevronsLeft className="h-5 w-5" />
              <span className="text-xs font-medium">Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* ---- Mobile Backdrop ---- */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={onClose}
        />
      )}

      {/* ---- Mobile Sidebar (overlay) ---- */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 lg:hidden
                    bg-white dark:bg-surface-900 border-r border-surface-200
                    dark:border-surface-700 shadow-2xl
                    transform transition-transform duration-300 ease-in-out
                    ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-surface-400
                     hover:text-surface-600 dark:hover:text-surface-300
                     hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
        >
          <FiX className="h-5 w-5" />
        </button>
        {sidebarContent}
      </aside>

      {/* ---- Desktop Sidebar ---- */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:z-30
                    bg-white dark:bg-surface-900
                    border-r border-surface-200 dark:border-surface-700
                    transition-all duration-300 ease-in-out
                    ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
