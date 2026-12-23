import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import {
  LayoutDashboard,
  Building2,
  Users,
  Wallet,
  FileText,
  UserRound,
  Settings,
  LogOut,
  Menu,
  X,
  Building,
  Home,
  DoorOpen,
  CalendarDays,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import { ROUTES } from '@/lib/constants';

const LANDLORD_NAV = [
  { path: '/landlord/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/landlord/properties', label: 'Properties', icon: Building2 },
  { label: 'Tenants', icon: Users, children: [
    { path: '/landlord/tenants', label: 'All Tenants' },
    { path: '/landlord/rent', label: 'Rent Records', icon: Wallet },
  ]},
  { path: '/landlord/documents', label: 'Documents', icon: FileText },
  { path: '/landlord/profile', label: 'Profile', icon: UserRound },
  { path: '/landlord/settings', label: 'Settings', icon: Settings },
];

const TENANT_NAV = [
  { path: '/tenant/dashboard', label: 'Home', icon: Home },
  { path: '/tenant/property', label: 'My Property', icon: Building },
  { path: '/tenant/rent', label: 'My Rent', icon: CalendarDays },
  { path: '/tenant/documents', label: 'Documents', icon: FileText },
  { path: '/tenant/profile', label: 'Profile', icon: UserRound },
];

export function Layout({ role }: { role: 'landlord' | 'tenant' }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = role === 'landlord' ? LANDLORD_NAV : TENANT_NAV;

  const isActive = (path: string) => {
    if (path === '/landlord/dashboard' || path === '/tenant/dashboard') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    setSidebarOpen(false);
  };

  if (role === 'landlord') {
    return (
      <div className="min-h-screen bg-background">
        {/* Mobile top bar */}
        <header className="fixed top-0 left-0 right-0 h-14 bg-surface border-b border-border z-40 lg:hidden safe-top">
          <div className="flex h-full items-center justify-between px-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="btn-icon p-2 -ml-2"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-base font-semibold text-primary-text truncate flex-1 px-4">
              Tenanto
            </h1>
            <div className="w-10" />
          </div>
        </header>

        {/* Mobile sidebar overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Mobile sidebar */}
        <aside
          className={cn(
            'fixed top-0 left-0 z-50 w-72 h-full bg-surface border-r border-border lg:hidden safe-top',
            'transform transition-transform duration-200 ease-out',
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          <div className="flex h-full flex-col">
            <div className="flex h-14 items-center justify-between px-4 border-b border-border">
              <h2 className="text-lg font-semibold text-primary-text">Menu</h2>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="btn-icon p-2"
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" role="navigation" aria-label="Main navigation">
              {navItems.map((item) => (
                <NavItem
                  key={item.path || item.label}
                  item={item}
                  isActive={isActive}
                  location={location}
                  onClick={() => setMobileMenuOpen(false)}
                />
              ))}
            </nav>
            <div className="border-t border-border p-3">
              <MobileUserMenu user={user!} onLogout={handleLogout} onClose={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        </aside>

        {/* Desktop sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-border lg:bg-surface lg:z-30 safe-top">
          <div className="flex h-full flex-col">
            <div className="flex h-14 items-center px-4 border-b border-border">
              <h1 className="text-lg font-semibold text-primary-text">Tenanto</h1>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" role="navigation" aria-label="Main navigation">
              {navItems.map((item) => (
                <NavItem
                  key={item.path || item.label}
                  item={item}
                  isActive={isActive}
                  location={location}
                />
              ))}
            </nav>
            <div className="border-t border-border p-3">
              <DesktopUserMenu user={user!} onLogout={handleLogout} />
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main
          className={cn(
            'min-h-screen transition-all duration-200',
            'lg:ml-64',
            'pt-14 lg:pt-0'
          )}
          role="main"
        >
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-surface border-t border-border z-40 lg:hidden safe-bottom" role="navigation" aria-label="Bottom navigation">
        <div className="flex h-full items-center justify-around">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 px-3 py-2 text-xs transition-colors',
                  isActive ? 'text-aqua' : 'text-secondary-text'
                )
              }
            >
              <item.icon className={cn('w-5 h-5', 'transition-colors')} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Main content */}
      <main className="pb-16 lg:pb-0" role="main">
        <header className="sticky top-0 z-30 h-14 bg-surface/80 backdrop-blur-sm border-b border-border lg:h-14">
          <div className="flex h-full items-center justify-between px-4">
            <h1 className="text-lg font-semibold text-primary-text">Tenanto</h1>
            <DesktopUserMenu user={user!} onLogout={handleLogout} />
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

interface NavItemProps {
  item: typeof LANDLORD_NAV[0];
  isActive: (path: string) => boolean;
  location: Location;
  onClick?: () => void;
}

function NavItem({ item, isActive, onClick }: NavItemProps) {
  if ('children' in item && item.children) {
    return (
      <div className="space-y-1">
        <button
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors',
            'text-secondary-text hover:text-primary-text hover:bg-background'
          )}
          aria-expanded="false"
        >
          <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
          <span className="flex-1">{item.label}</span>
          <ChevronRight className="w-4 h-4 text-secondary-text" />
        </button>
        <div className="pl-10 space-y-0.5">
          {item.children.map((child) => (
            <NavLink
              key={child.path}
              to={child.path}
              className={({ isActive: childActive }) =>
                cn(
                  'block px-3 py-2 text-sm rounded-lg transition-colors',
                  childActive ? 'bg-aqua/10 text-aqua font-medium' : 'text-secondary-text hover:text-primary-text hover:bg-background'
                )
              }
              onClick={onClick}
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      </div>
    );
  }

  return (
    <NavLink
      to={item.path!}
      className={({ isActive: linkActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors',
          linkActive ? 'bg-aqua/10 text-aqua' : 'text-secondary-text hover:text-primary-text hover:bg-background'
        )
      }
      onClick={onClick}
    >
      <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </NavLink>
  );
}

function MobileUserMenu({ user, onLogout, onClose }: { user: any; onLogout: () => void; onClose: () => void }) {
  return (
    <div className="flex items-center gap-3 px-2 py-2">
      <div className="w-10 h-10 rounded-full bg-aqua/10 flex items-center justify-center text-aqua font-medium text-sm">
        {user.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-primary-text truncate">{user.name}</p>
        <p className="text-xs text-secondary-text truncate capitalize">{user.role}</p>
      </div>
      <button onClick={() => { onLogout(); onClose(); }} className="btn-ghost btn-icon p-1.5" aria-label="Logout">
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  );
}

function DesktopUserMenu({ user, onLogout }: { user: any; onLogout: () => void }) {
  return (
    <div className="flex items-center gap-3 px-2 py-2">
      <div className="w-10 h-10 rounded-full bg-aqua/10 flex items-center justify-center text-aqua font-medium text-sm">
        {user.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0 lg:hidden">
        <p className="text-sm font-medium text-primary-text truncate">{user.name}</p>
        <p className="text-xs text-secondary-text truncate capitalize">{user.role}</p>
      </div>
      <button onClick={onLogout} className="btn-ghost btn-icon p-2" aria-label="Logout">
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  );
}