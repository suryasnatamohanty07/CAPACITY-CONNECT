import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
  X,
  CheckCheck,
  Globe,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from '../components/BrandElements';
import { Avatar } from '../components/UIPrimitives';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';

export default function DashboardLayout({ navItems, roleLabel, children }) {
  const { user, logout } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (name) => {
    setCollapsedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/profile/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (_) {
      // Ignore silent poll failure
    }
  };

  useEffect(() => {
    fetchNotifications();
    const onClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const markAllRead = async () => {
    try {
      await api.put('/profile/notifications/read-all');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (_) {}
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (user?.role === 'trainee') {
      navigate(`/trainee/marketplace?search=${encodeURIComponent(searchQuery.trim())}`);
    } else if (user?.role === 'trainer') {
      navigate(`/trainer/courses?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate(`/admin/users?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const segments = location.pathname.split('/').filter(Boolean);
  const currentLabel =
    navItems.find((n) => location.pathname === n.to || (n.to !== `/${user?.role}` && location.pathname.startsWith(n.to)))
      ?.label || segments[segments.length - 1] || 'Overview';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#1b1c19] text-slate-200">
      {/* Brand header with signature subtle grid */}
      <div className="bg-chalk-grid-sm flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo light />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role tag */}
      <div className="px-5 pt-4 pb-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3aa17e]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5ee3b4]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#3aa17e]" />
          {roleLabel} Workspace
        </span>
      </div>

      {/* Nav links (supports grouped collapsible sections!) */}
      <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-2" aria-label="Dashboard navigation">
        {(() => {
          const hasGroups = navItems.some((item) => Boolean(item.group));
          if (!hasGroups) {
            return navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive ? 'bg-[#f58a1f] text-white shadow-sm' : 'text-slate-300 hover:bg-white/8 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            });
          }
          const groups = {};
          navItems.forEach((item) => {
            const g = item.group || 'Core';
            if (!groups[g]) groups[g] = [];
            groups[g].push(item);
          });
          return Object.entries(groups).map(([groupName, items]) => {
            const closed = Boolean(collapsedGroups[groupName]);
            return (
              <div key={groupName} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(groupName)}
                  className="flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-white"
                >
                  <span>{groupName}</span>
                  <ChevronDown className={`h-3 w-3 transition-transform ${closed ? '-rotate-90' : ''}`} />
                </button>
                {!closed &&
                  items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                            isActive ? 'bg-[#f58a1f] text-white shadow-sm' : 'text-slate-300 hover:bg-white/8 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    );
                  })}
              </div>
            );
          });
        })()}
      </nav>

      {/* Bottom user card */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
          <Avatar name={user?.fullName} src={user?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f7fb]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0 shadow-2xl">{SidebarContent}</div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-slate-950/60 backdrop-blur-sm"
            aria-label="Close navigation overlay"
          />
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav className="hidden items-center gap-1.5 text-sm sm:flex" aria-label="Breadcrumb">
              <span className="font-medium text-slate-400">{roleLabel}</span>
              <ChevronRight className="h-4 w-4 text-slate-300" />
              <span className="font-semibold capitalize text-slate-900">{currentLabel}</span>
            </nav>
          </div>

          {/* Search */}
          <form onSubmit={handleGlobalSearch} className="hidden max-w-sm flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses, users, resources..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            {/* Multilingual Switcher (EN / HI / OR) */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex">
              <Globe className="h-4 w-4 text-indigo-600" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Select interface language"
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  if (!notifOpen) fetchNotifications();
                }}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-pop sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-slate-400">
                        You are all caught up!
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          className={`px-4 py-3 text-sm ${n.isRead ? 'bg-white' : 'bg-indigo-50/40'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-slate-900">{n.title}</p>
                            {!n.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{n.message}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    to={`/${user?.role}/notifications`}
                    onClick={() => setNotifOpen(false)}
                    className="block border-t border-slate-100 bg-slate-50 py-2.5 text-center text-xs font-semibold text-indigo-600 hover:bg-slate-100"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 text-sm transition hover:bg-slate-50"
              >
                <Avatar name={user?.fullName} src={user?.avatarUrl} size="sm" />
                <span className="hidden max-w-[120px] truncate font-semibold text-slate-800 sm:inline">
                  {user?.fullName}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-pop">
                  <div className="border-b border-slate-100 px-4 py-2">
                    <p className="truncate text-sm font-bold text-slate-900">{user?.fullName}</p>
                    <p className="text-xs capitalize text-slate-500">{user?.role}</p>
                  </div>
                  {user?.role !== 'admin' && (
                    <Link
                      to={`/${user?.role}/profile`}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <UserIcon className="h-4 w-4 text-slate-400" /> My Profile
                    </Link>
                  )}
                  <Link
                    to={`/${user?.role}/settings`}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Settings className="h-4 w-4 text-slate-400" /> Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
