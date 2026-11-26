import { lazy, Suspense, useEffect, useState } from 'react';
import { ContentProvider, useContent } from './content/store';
import { Site } from './site/Site';

// The admin area includes charts, reporting and export tools. Do not load any
// of that JavaScript for normal website visitors.
const AdminApp = lazy(() =>
  import('./admin/AdminApp').then((module) => ({ default: module.AdminApp }))
);

function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

function DocumentTitle() {
  const { content } = useContent();
  useEffect(() => {
    document.title = `${content.business.name} | ${content.business.tagline}`;
  }, [content.business.name, content.business.tagline]);
  return null;
}

export default function App() {
  const hash = useHashRoute();
  const isAdmin = hash.startsWith('#/admin');

  useEffect(() => {
    const id = window.location.hash.replace(/^#/, '');
    if (!isAdmin && id && !id.startsWith('/')) {
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    } else {
      window.scrollTo(0, 0);
    }
  }, [isAdmin, hash]);

  return (
    <ContentProvider>
      <DocumentTitle />
      {isAdmin ? (
        <Suspense fallback={<div style={{ padding: 24 }}>Loading admin…</div>}>
          <AdminApp />
        </Suspense>
      ) : (
        <Site />
      )}
    </ContentProvider>
  );
}
