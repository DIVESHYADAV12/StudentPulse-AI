import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageContainer } from './PageContainer';
import { BrandLogo } from '../common/BrandLogo';
import {
  LayoutDashboard,
  Target,
  BrainCircuit,
  TrendingUp,
  Bot,
  User,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Gamepad2,
  Map as MapIcon,
} from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Dashboard', shortName: 'Home', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Profile', shortName: 'Profile', path: '/profile', icon: User },
  { name: 'Skill Gap', shortName: 'Gaps', path: '/skill-gap', icon: Target },
  { name: 'Roadmaps', shortName: 'Roadmaps', path: '/roadmaps', icon: MapIcon },
  { name: 'Interview Prep', shortName: 'Interview', path: '/interview-prep', icon: BrainCircuit },
  { name: 'Skill Quiz', shortName: 'Quiz', path: '/skill-quiz', icon: Gamepad2 },
  { name: 'Action Plan', shortName: 'Plan', path: '/action-plan', icon: TrendingUp },
  { name: 'Career Mentor', shortName: 'Mentor', path: '/career-mentor', icon: Bot },
];

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const displayName = user?.full_name || 'Student';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('') || 'S';

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-150 backdrop-blur-md ${
        scrolled
          ? 'bg-surface/95 border-line-strong shadow-card'
          : 'bg-surface/85 border-line'
      }`}
    >
      <PageContainer className="h-16 sm:h-[72px] flex items-center justify-between gap-3">
        {/* Brand Logo (never clipped) */}
        <NavLink
          to="/dashboard"
          className="flex items-center group shrink-0 whitespace-nowrap rounded-control py-1"
        >
          <BrandLogo size="md" />
        </NavLink>

        {/* Desktop Nav Pill (>=1024px) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 bg-surface-muted p-1 rounded-2xl border border-line min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `relative flex items-center gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-control text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
                    isActive
                      ? 'bg-surface text-forest-900 shadow-soft border border-line-strong'
                      : 'text-ink-secondary hover:text-ink-primary hover:bg-surface/60 border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-forest-700' : 'text-ink-muted'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="xl:hidden">{item.shortName}</span>
                    <span className="hidden xl:inline">{item.name}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-pill bg-forest-700"
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Controls: User Menu + Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {/* User Dropdown */}
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={userMenuOpen}
              title={displayName}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-control bg-surface-muted hover:bg-cream-200/80 border border-line-strong transition-all duration-150 text-left max-w-[180px] sm:max-w-[230px] lg:max-w-[170px] xl:max-w-[230px]"
            >
              <div className="w-7 h-7 rounded-lg bg-forest-800 text-white font-bold flex items-center justify-center text-[11px] shadow-sm shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block min-w-0">
                <p className="text-xs font-bold text-ink-primary truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[10px] text-forest-800 font-semibold leading-tight">
                  Student
                </p>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-ink-muted shrink-0 transition-transform duration-150 ${
                  userMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {userMenuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 mt-2 w-60 rounded-card bg-surface border border-line-strong shadow-premium p-2 z-50"
              >
                <div className="px-3 py-2 border-b border-line mb-1">
                  <p className="text-xs font-bold text-ink-primary truncate" title={displayName}>
                    {displayName}
                  </p>
                  {user?.email && (
                    <p className="text-[11px] text-ink-muted truncate mt-0.5">{user.email}</p>
                  )}
                </div>

                <NavLink
                  to="/profile"
                  role="menuitem"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-control text-xs font-semibold text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors duration-150"
                >
                  <User className="w-4 h-4 text-forest-700" aria-hidden="true" />
                  Profile &amp; Settings
                </NavLink>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-control text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors duration-150 mt-0.5"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Mobile Drawer Button (<1024px) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 rounded-control bg-surface-muted hover:bg-cream-200/80 border border-line-strong text-ink-primary transition-colors duration-150"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </PageContainer>

      {/* Mobile Drawer Menu (<1024px) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-line bg-surface shadow-premium"
        >
          <PageContainer className="py-4 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-control text-sm font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-forest-50 text-forest-900 border border-forest-200'
                        : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-muted border border-transparent'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 text-forest-700 shrink-0" aria-hidden="true" />
                  {item.name}
                </NavLink>
              );
            })}
            <div className="pt-2.5 mt-2.5 border-t border-line">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-control text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors duration-150"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </PageContainer>
        </nav>
      )}
    </header>
  );
};
