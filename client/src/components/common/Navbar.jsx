/**
 * Navbar
 * -------------------------------------------------
 * Top navigation bar with hamburger toggle, theme switch,
 * notification bell, and user avatar dropdown.
 *
 * Props:
 *   onMenuToggle – toggles mobile sidebar
 */

import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FiMenu,
  FiSun,
  FiMoon,
  FiBell,
  FiUser,
  FiLogOut,
  FiChevronDown,
} from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import Badge from './Badge';

export default function Navbar({ onMenuToggle }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /** Format role for display */
  const formatRole = (role) => {
    if (!role) return 'User';
    return role
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  /** Get initials from user name */
  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header
      className="sticky top-0 z-20 h-16 flex items-center justify-between px-4 sm:px-6
                 bg-white/80 dark:bg-surface-800/80 backdrop-blur-lg
                 border-b border-surface-200 dark:border-surface-700"
    >
      {/* ---- Left: Hamburger (mobile) ---- */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg text-surface-500 hover:text-surface-700
                     dark:text-surface-400 dark:hover:text-surface-200
                     hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
        >
          <FiMenu className="h-5 w-5" />
        </button>
      </div>

      {/* ---- Right: Actions ---- */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-lg text-surface-500 hover:text-surface-700
                     dark:text-surface-400 dark:hover:text-surface-200
                     hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <FiSun className="h-5 w-5" />
          ) : (
            <FiMoon className="h-5 w-5" />
          )}
        </button>

        {/* Notification bell */}
        <button
          className="relative p-2.5 rounded-lg text-surface-500 hover:text-surface-700
                     dark:text-surface-400 dark:hover:text-surface-200
                     hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
        >
          <FiBell className="h-5 w-5" />
          {/* Notification dot */}
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2
                           ring-white dark:ring-surface-800" />
        </button>

        {/* Divider */}
        <div className="h-8 w-px bg-surface-200 dark:bg-surface-700 mx-1 hidden sm:block" />

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 p-1.5 pr-3 rounded-lg
                       hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
          >
            {/* Avatar */}
            <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center
                            justify-center text-white text-xs font-bold">
              {getInitials(user?.name)}
            </div>

            {/* Name + role (hidden on mobile) */}
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-surface-800 dark:text-surface-200 leading-tight">
                {user?.name || 'User'}
              </p>
              <p className="text-[11px] text-surface-500 dark:text-surface-400">
                {formatRole(user?.role)}
              </p>
            </div>

            <FiChevronDown
              className={`h-4 w-4 text-surface-400 transition-transform duration-200
                         hidden sm:block ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-surface-800
                            rounded-xl shadow-lg border border-surface-200 dark:border-surface-700
                            py-2 animate-scale-in origin-top-right z-50">
              {/* User info */}
              <div className="px-4 py-3 border-b border-surface-100 dark:border-surface-700">
                <p className="text-sm font-semibold text-surface-900 dark:text-white">
                  {user?.name || 'User'}
                </p>
                <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                  {user?.email || ''}
                </p>
                <div className="mt-2">
                  <Badge variant="info" size="sm">
                    {formatRole(user?.role)}
                  </Badge>
                </div>
              </div>

              {/* Menu links */}
              <div className="py-1">
                <Link
                  to="/profile"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-surface-700
                             dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-700
                             transition-colors"
                >
                  <FiUser className="h-4 w-4" />
                  Profile
                </Link>
              </div>

              {/* Logout */}
              <div className="border-t border-surface-100 dark:border-surface-700 pt-1">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-sm
                             text-red-600 dark:text-red-400 hover:bg-red-50
                             dark:hover:bg-red-900/20 transition-colors"
                >
                  <FiLogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
