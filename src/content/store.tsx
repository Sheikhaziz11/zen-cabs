import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { defaultContent } from './defaults';
import type { SiteContent } from './types';

export const STORAGE_KEY = 'zen-cabs-content-v2';
export const CLOUD_KEY = 'zen-cabs-cloud-v1';
export const PIN_KEY = 'zen-cabs-admin-pin';
export const DEFAULT_PIN = 'zencabs';

/**
 * Public cloud config. When filled in (and the site rebuilt), every visitor's browser
 * loads the latest published content from your Supabase table on page load.
 */
export const CLOUD_PUBLIC = { url: '', anonKey: '', table: 'zen_site' };

export interface CloudSettings {
  url: string;
  anonKey: string;
  serviceKey: string;
  table: string;
}

export function loadCloudSettings(): CloudSettings {
  const base: CloudSettings = { url: CLOUD_PUBLIC.url, anonKey: CLOUD_PUBLIC.anonKey, serviceKey: '', table: CLOUD_PUBLIC.table || 'zen_site' };
  try {
    const raw = localStorage.getItem(CLOUD_KEY);
    if (raw) return { ...base, ...(JSON.parse(raw) as Partial<CloudSettings>) };
  } catch {
    /* ignore */
  }
  return base;
}

export function saveCloudSettings(s: CloudSettings) {
  localStorage.setItem(CLOUD_KEY, JSON.stringify(s));
}

const authHeaders = (key: string) => ({ apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' });

export async function cloudPull(s: { url: string; anonKey: string; serviceKey?: string; table: string }): Promise<SiteContent | null> {
  const key = s.anonKey || s.serviceKey || '';
  const base = s.url.replace(/\/$/, '');
  const res = await fetch(`${base}/rest/v1/${s.table}?id=eq.main&select=content`, { headers: authHeaders(key) });
  if (!res.ok) throw new Error(`Cloud read failed (${res.status})`);
  const rows = (await res.json()) as { content?: unknown }[];
  return rows[0]?.content ? normalize(rows[0].content) : null;
}

export async function cloudPush(s: CloudSettings, content: SiteContent) {
  const key = s.serviceKey || s.anonKey;
  const base = s.url.replace(/\/$/, '');
  const res = await fetch(`${base}/rest/v1/${s.table}`, {
    method: 'POST',
    headers: { ...authHeaders(key), Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{ id: 'main', content, updated_at: new Date().toISOString() }]),
  });
  if (!res.ok) throw new Error(`Cloud write failed (${res.status}): ${(await res.text()).slice(0, 160)}`);
}

/** Merge any stored/imported JSON with defaults so new fields never break the site. */
export function normalize(raw: unknown): SiteContent {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SiteContent>;
  const d = defaultContent;
  return {
    version: d.version,
    updatedAt: r.updatedAt ?? d.updatedAt,
    business: { ...d.business, ...(r.business ?? {}) },
    hero: { ...d.hero, ...(r.hero ?? {}) },
    about: { ...d.about, ...(r.about ?? {}) },
    chatbot: { ...d.chatbot, ...(r.chatbot ?? {}) },
    stats: Array.isArray(r.stats) ? r.stats : d.stats,
    fleet: Array.isArray(r.fleet) ? r.fleet.map((v) => ({ ...d.fleet[0], ...v })) : d.fleet,
    rateNotes: Array.isArray(r.rateNotes) ? r.rateNotes : d.rateNotes,
    services: Array.isArray(r.services) ? r.services : d.services,
    features: Array.isArray(r.features) ? r.features : d.features,
    routes: Array.isArray(r.routes) ? r.routes : d.routes,
    faqs: Array.isArray(r.faqs) ? r.faqs : d.faqs,
    policies: Array.isArray(r.policies) ? r.policies : d.policies,
  };
}

export function loadLocal(): SiteContent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveLocal(c: SiteContent) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
}

export type ContentSource = 'defaults' | 'local' | 'cloud';

export interface PublishResult {
  local: boolean;
  cloud: 'skipped' | 'ok' | 'error';
  error?: string;
}

interface ContentContextValue {
  content: SiteContent;
  source: ContentSource;
  cloudStatus: string;
  publish: (next: SiteContent) => Promise<PublishResult>;
  applyRemote: (remote: SiteContent) => void;
  resetAll: () => void;
}

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ content: SiteContent; source: ContentSource }>(() => {
    const local = loadLocal();
    return { content: local ?? defaultContent, source: local ? 'local' : 'defaults' };
  });
  const [cloudStatus, setCloudStatus] = useState('');

  useEffect(() => {
    const s = loadCloudSettings();
    if (!s.url || !(s.anonKey || s.serviceKey)) return;
    let cancelled = false;
    cloudPull(s)
      .then((remote) => {
        if (cancelled || !remote) return;
        const local = loadLocal();
        if (!local || (remote.updatedAt || '') >= (local.updatedAt || '')) {
          setState({ content: remote, source: 'cloud' });
          try {
            saveLocal(remote);
          } catch {
            /* storage full – ignore */
          }
          setCloudStatus('Live content loaded from cloud.');
        } else {
          setCloudStatus('This device has newer unsaved changes than the cloud. Save to publish them.');
        }
      })
      .catch((e: Error) => setCloudStatus(`Cloud unavailable: ${e.message}`));
    return () => {
      cancelled = true;
    };
  }, []);

  const publish = useCallback(async (next: SiteContent): Promise<PublishResult> => {
    const stamped: SiteContent = { ...next, updatedAt: new Date().toISOString() };
    let local = true;
    try {
      saveLocal(stamped);
    } catch {
      local = false;
    }
    setState({ content: stamped, source: 'local' });
    const s = loadCloudSettings();
    if (!s.url || !(s.serviceKey || s.anonKey)) return { local, cloud: 'skipped' };
    try {
      await cloudPush(s, stamped);
      setState({ content: stamped, source: 'cloud' });
      return { local, cloud: 'ok' };
    } catch (e) {
      return { local, cloud: 'error', error: (e as Error).message };
    }
  }, []);

  const applyRemote = useCallback((remote: SiteContent) => {
    setState({ content: remote, source: 'cloud' });
    try {
      saveLocal(remote);
    } catch {
      /* ignore */
    }
  }, []);

  const resetAll = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({ content: defaultContent, source: 'defaults' });
  }, []);

  const value = useMemo<ContentContextValue>(
    () => ({ content: state.content, source: state.source, cloudStatus, publish, applyRemote, resetAll }),
    [state, cloudStatus, publish, applyRemote, resetAll],
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used inside ContentProvider');
  return ctx;
}
