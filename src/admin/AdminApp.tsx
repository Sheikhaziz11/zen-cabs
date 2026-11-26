import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/admin/auth/AuthProvider';
import { Login } from '@/admin/auth/Login';
import '@/admin/admin.css';

// Split each admin page into its own chunk. Recharts is now only downloaded
// when Dashboard is opened, and reports/settings/content stay out of the
// initial admin login bundle.
const Dashboard = lazy(() => import('@/admin/pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const BookingsPage = lazy(() => import('@/admin/pages/BookingsPage').then((m) => ({ default: m.BookingsPage })));
const ReportsPage = lazy(() => import('@/admin/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import('@/admin/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const ContentEditor = lazy(() => import('@/admin/Admin').then((m) => ({ default: m.Admin })));

type AdminRoute = 'dashboard' | 'bookings' | 'reports' | 'settings' | 'content';

function useAdminRoute(): [AdminRoute, (r: AdminRoute) => void] {
  const read = (): AdminRoute => {
    const h = window.location.hash.replace(/^#\/admin\/?/, '');
    if (h.startsWith('bookings')) return 'bookings';
    if (h.startsWith('reports')) return 'reports';
    if (h.startsWith('settings')) return 'settings';
    if (h.startsWith('content')) return 'content';
    return 'dashboard';
  };
  const [route, setRoute] = useState<AdminRoute>(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const go = (r: AdminRoute) => {
    window.location.hash = r === 'dashboard' ? '#/admin' : `#/admin/${r}`;
  };
  return [route, go];
}

const NAV: { id: AdminRoute; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'bookings', label: 'Bookings', icon: '📒' },
  { id: 'reports', label: 'Reports', icon: '📈' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
  { id: 'content', label: 'Website Content', icon: '🌐' },
];

function RouteContent({ route }: { route: AdminRoute }) {
  return (
    <Suspense fallback={<div className="zc-admin-loading">Loading section…</div>}>
      {route === 'dashboard' && <Dashboard />}
      {route === 'bookings' && <BookingsPage />}
      {route === 'reports' && <ReportsPage />}
      {route === 'settings' && <SettingsPage />}
      {route === 'content' && <ContentEditor />}
    </Suspense>
  );
}

function Shell() {
  const { session, loading, signOut } = useAuth();
  const [route, go] = useAdminRoute();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (loading) return <div className="zc-admin-loading">Loading…</div>;
  if (!session) return <Login />;

  return (
    <div className="zc-admin-shell">
      <aside className={`zc-admin-sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="zc-admin-brand">
          <span className="zc-login-sq" />
          ZEN CABS
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.id}
              className={route === n.id ? 'active' : ''}
              onClick={() => {
                go(n.id);
                setDrawerOpen(false);
              }}
            >
              <span>{n.icon}</span> {n.label}
            </button>
          ))}
        </nav>
        <button className="zc-admin-logout" onClick={() => signOut()}>
          🚪 Logout
        </button>
      </aside>
      {drawerOpen && <div className="zc-admin-scrim" onClick={() => setDrawerOpen(false)} />}

      <div className="zc-admin-main">
        <header className="zc-admin-topbar">
          <button className="zc-admin-burger" onClick={() => setDrawerOpen(true)} aria-label="Menu">
            ☰
          </button>
          <div className="zc-admin-topbar-title">{NAV.find((n) => n.id === route)?.label}</div>
          <a className="zc-admin-view-site" href="#/" target="_blank" rel="noreferrer">
            View site ↗
          </a>
        </header>
        <main className="zc-admin-content">
          <RouteContent route={route} />
        </main>
      </div>
    </div>
  );
}

export function AdminApp() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
