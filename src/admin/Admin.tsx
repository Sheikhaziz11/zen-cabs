import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Bot,
  Building2,
  CarFront,
  Cloud,
  Database,
  Eye,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Map as MapIcon,
  Menu,
  Save,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { uid } from '../content/format';
import { CLOUD_PUBLIC, DEFAULT_PIN, PIN_KEY, cloudPull, cloudPush, loadCloudSettings, normalize, saveCloudSettings, useContent, type CloudSettings } from '../content/store';
import { VEHICLE_CATEGORIES, type SiteContent, type Vehicle } from '../content/types';
import { BrandMark, iconOptions } from '../site/ui';
import { ImagePicker, ListEditor, NumberInput, SelectInput, TagsInput, TextArea, TextInput, Toggle } from './fields';

type SectionKey = 'overview' | 'business' | 'hero' | 'fleet' | 'services' | 'about' | 'routes' | 'faq' | 'policies' | 'chatbot' | 'backup' | 'security';

const SECTIONS: { key: SectionKey; label: string; icon: ReactNode }[] = [
  { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
  { key: 'business', label: 'Business info', icon: <Building2 size={16} /> },
  { key: 'hero', label: 'Hero & stats', icon: <ImageIcon size={16} /> },
  { key: 'fleet', label: 'Fleet & rate card', icon: <CarFront size={16} /> },
  { key: 'services', label: 'Services', icon: <Sparkles size={16} /> },
  { key: 'about', label: 'About & why us', icon: <Info size={16} /> },
  { key: 'routes', label: 'Outstation routes', icon: <MapIcon size={16} /> },
  { key: 'faq', label: 'FAQ', icon: <HelpCircle size={16} /> },
  { key: 'policies', label: 'Policies', icon: <FileText size={16} /> },
  { key: 'chatbot', label: 'Chatbot', icon: <Bot size={16} /> },
  { key: 'backup', label: 'Backup & cloud sync', icon: <Cloud size={16} /> },
  { key: 'security', label: 'Admin PIN', icon: <Lock size={16} /> },
];

const getPin = () => localStorage.getItem(PIN_KEY) || DEFAULT_PIN;

export function Admin() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem('zen-admin-authed') === '1');
  if (!authed)
    return (
      <Login
        onSuccess={() => {
          sessionStorage.setItem('zen-admin-authed', '1');
          setAuthed(true);
        }}
      />
    );
  return (
    <AdminShell
      onLogout={() => {
        sessionStorage.removeItem('zen-admin-authed');
        setAuthed(false);
      }}
    />
  );
}

function Login({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (pin === getPin()) onSuccess();
    else setErr('Incorrect PIN. Try again.');
  }
  return (
    <div className="adm-login">
      <form className="adm-login-card" onSubmit={submit}>
        <BrandMark size={72} compact={false} className="adm-login-logo" />
        <h1>Zen Cabs Admin</h1>
        <p>Staff only. Enter your admin PIN to manage the website content.</p>
        <input type="password" value={pin} autoFocus placeholder="Admin PIN" onChange={(e) => setPin(e.target.value)} />
        {err && <div className="adm-error">{err}</div>}
        <button className="adm-btn adm-btn-primary adm-btn-block" type="submit">
          <Lock size={15} /> Unlock
        </button>
        <a href="#home" className="adm-login-back">
          ← Back to website
        </a>
        {getPin() === DEFAULT_PIN && <small>First time? The default PIN is “{DEFAULT_PIN}”. Change it under Admin PIN after logging in.</small>}
      </form>
    </div>
  );
}

function AdminShell({ onLogout }: { onLogout: () => void }) {
  const { content, publish, resetAll, source, cloudStatus, applyRemote } = useContent();
  const [draft, setDraft] = useState<SiteContent>(content);
  const [section, setSection] = useState<SectionKey>('overview');
  const [navOpen, setNavOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const baseRef = useRef(content);

  useEffect(() => {
    if (content !== baseRef.current) {
      const wasClean = JSON.stringify(draft) === JSON.stringify(baseRef.current);
      baseRef.current = content;
      if (wasClean) setDraft(content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(content), [draft, content]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  async function save() {
    setSaving(true);
    const r = await publish(draft);
    setSaving(false);
    if (!r.local) setToast('Could not save — browser storage is full. Remove or shrink some uploaded images.');
    else if (r.cloud === 'ok') setToast('Saved and published to cloud ✓');
    else if (r.cloud === 'error') setToast(`Saved on this device, but cloud publish failed: ${r.error}`);
    else setToast('Saved on this device ✓ (set up cloud sync to publish for all visitors)');
  }

  const set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setBiz = (p: Partial<SiteContent['business']>) => setDraft((d) => ({ ...d, business: { ...d.business, ...p } }));
  const setHero = (p: Partial<SiteContent['hero']>) => setDraft((d) => ({ ...d, hero: { ...d.hero, ...p } }));
  const setAbout = (p: Partial<SiteContent['about']>) => setDraft((d) => ({ ...d, about: { ...d.about, ...p } }));
  const setChat = (p: Partial<SiteContent['chatbot']>) => setDraft((d) => ({ ...d, chatbot: { ...d.chatbot, ...p } }));

  const current = SECTIONS.find((s) => s.key === section)!;

  return (
    <div className="adm">
      <aside className={`adm-side${navOpen ? ' open' : ''}`}>
        <div className="adm-side-head">
          <BrandMark size={40} />
          <div>
            <strong>{draft.business.name}</strong>
            <span>Admin panel</span>
          </div>
          <button className="adm-icon-btn adm-side-close" onClick={() => setNavOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <nav>
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              className={section === s.key ? 'active' : ''}
              onClick={() => {
                setSection(s.key);
                setNavOpen(false);
              }}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a href="#home" className="adm-btn adm-btn-ghost adm-btn-block">
            <Eye size={15} /> View website
          </a>
          <button className="adm-btn adm-btn-ghost adm-btn-block" onClick={onLogout}>
            <LogOut size={15} /> Log out
          </button>
        </div>
      </aside>
      {navOpen && <div className="adm-backdrop" onClick={() => setNavOpen(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button className="adm-icon-btn adm-menu" onClick={() => setNavOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="adm-top-title">
            <h1>{current.label}</h1>
            <span className={`adm-pill ${dirty ? 'warn' : 'ok'}`}>{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          </div>
          <div className="adm-top-actions">
            <button className="adm-btn adm-btn-ghost" onClick={() => setDraft(content)} disabled={!dirty}>
              Discard
            </button>
            <button className="adm-btn adm-btn-primary" onClick={save} disabled={!dirty || saving}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </header>
        <div className="adm-body">
          {section === 'overview' && <Overview draft={draft} source={source} cloudStatus={cloudStatus} go={setSection} />}

          {section === 'business' && (
            <Panel title="Business details" text="Shown in the header, hero, location section, footer and the chatbot.">
              <ImagePicker label="Logo" value={draft.business.logo} onChange={(v) => setBiz({ logo: v })} hint="Upload your square ZEN logo (PNG/JPG). It replaces the built-in vector logo in the header, footer and admin." />
              <div className="adm-grid-2">
                <TextInput label="Business name" value={draft.business.name} onChange={(v) => setBiz({ name: v })} />
                <TextInput label="Tagline" value={draft.business.tagline} onChange={(v) => setBiz({ tagline: v })} />
                <TextInput label="Primary phone" value={draft.business.phonePrimary} onChange={(v) => setBiz({ phonePrimary: v })} hint="10-digit number, e.g. 9892955145" />
                <TextInput label="Secondary phone" value={draft.business.phoneSecondary} onChange={(v) => setBiz({ phoneSecondary: v })} />
                <TextInput label="WhatsApp number" value={draft.business.whatsapp} onChange={(v) => setBiz({ whatsapp: v })} hint="All booking buttons open this number" />
                <TextInput label="Email (optional)" value={draft.business.email} onChange={(v) => setBiz({ email: v })} />
                <TextInput label="Founder name" value={draft.business.founder} onChange={(v) => setBiz({ founder: v })} />
                <TextInput label="Founder title" value={draft.business.founderTitle} onChange={(v) => setBiz({ founderTitle: v })} />
                <TextInput label="Working hours" value={draft.business.hours} onChange={(v) => setBiz({ hours: v })} />
                <TextInput label="Short locality" value={draft.business.locality} onChange={(v) => setBiz({ locality: v })} hint="e.g. Malad East, Mumbai" />
              </div>
              <TextArea label="Full address" value={draft.business.address} onChange={(v) => setBiz({ address: v })} rows={2} />
              <TextInput label="Google Maps search text" value={draft.business.mapQuery} onChange={(v) => setBiz({ mapQuery: v })} hint="Used for the embedded map and the Get Directions button" />
              <TagsInput label="Service areas" value={draft.business.serviceAreas} onChange={(v) => setBiz({ serviceAreas: v })} />
              <div className="adm-grid-2">
                <TextInput label="Instagram URL (optional)" value={draft.business.instagram} onChange={(v) => setBiz({ instagram: v })} />
                <TextInput label="Facebook URL (optional)" value={draft.business.facebook} onChange={(v) => setBiz({ facebook: v })} />
              </div>
            </Panel>
          )}

          {section === 'hero' && (
            <>
              <Panel title="Hero banner" text="The first thing visitors see.">
                <ImagePicker label="Hero background photo" value={draft.hero.image} onChange={(v) => setHero({ image: v })} hint="Wide landscape photos work best" />
                <div className="adm-grid-2">
                  <TextInput label="Small kicker line" value={draft.hero.kicker} onChange={(v) => setHero({ kicker: v })} />
                  <TextInput label="Big title" value={draft.hero.title} onChange={(v) => setHero({ title: v })} />
                  <TextInput label="Headline" value={draft.hero.headline} onChange={(v) => setHero({ headline: v })} />
                  <TextInput label="Headline accent (italic)" value={draft.hero.accent} onChange={(v) => setHero({ accent: v })} />
                </div>
                <TextArea label="Description" value={draft.hero.description} onChange={(v) => setHero({ description: v })} />
                <Toggle label="Show starting-price chips in the hero" checked={draft.hero.showRateChips} onChange={(v) => setHero({ showRateChips: v })} hint="Pulled automatically from the rate card" />
              </Panel>
              <Panel title="Stats strip" text="Four short numbers shown under the hero. Keep them truthful — they are easy to update here any time.">
                <ListEditor
                  label="Stat"
                  items={draft.stats}
                  onChange={(v) => set('stats', v)}
                  title={(s) => `${s.value} — ${s.label}`}
                  create={() => ({ id: uid(), value: '10+', label: 'New stat' })}
                  render={(s, up) => (
                    <div className="adm-grid-2">
                      <TextInput label="Value" value={s.value} onChange={(v) => up({ value: v })} />
                      <TextInput label="Label" value={s.label} onChange={(v) => up({ label: v })} />
                    </div>
                  )}
                />
              </Panel>
            </>
          )}

          {section === 'fleet' && (
            <>
              <Panel title="Vehicles & rates" text="Each vehicle appears in the rate card. Tick “Featured” to show it in the fleet grid on the home page. Leave a price blank to show “Call for rate”.">
                <ListEditor<Vehicle>
                  label="Vehicle"
                  items={draft.fleet}
                  onChange={(v) => set('fleet', v)}
                  title={(v) => `${v.name}${v.cityPackage ? ` · ₹${v.cityPackage.toLocaleString('en-IN')}` : ' · on request'}`}
                  create={() => ({ id: uid(), name: 'New vehicle', category: 'Sedan', seats: '4 + 1', bags: '2 bags', image: 'asset:sedan', cityPackage: null, extraHour: null, extraKm: null, outstationKm: null, driverAllowance: 500, featured: false, highlights: '' })}
                  render={(v, up) => (
                    <>
                      <div className="adm-grid-2">
                        <TextInput label="Vehicle name" value={v.name} onChange={(x) => up({ name: x })} />
                        <SelectInput label="Category" value={v.category} onChange={(x) => up({ category: x as Vehicle['category'] })} options={VEHICLE_CATEGORIES.map((c) => ({ value: c, label: c }))} />
                        <TextInput label="Seats" value={v.seats} onChange={(x) => up({ seats: x })} hint="e.g. 6 + 1" />
                        <TextInput label="Luggage" value={v.bags} onChange={(x) => up({ bags: x })} />
                      </div>
                      <TextArea label="One-line highlight" value={v.highlights} onChange={(x) => up({ highlights: x })} rows={2} />
                      <ImagePicker label="Vehicle photo" value={v.image} onChange={(x) => up({ image: x })} hint="Upload your own car photo or pick a built-in one" />
                      <div className="adm-rates-box">
                        <span className="adm-label">RATE CARD (₹)</span>
                        <div className="adm-grid-3">
                          <NumberInput label="Local 8 hr / 80 km" value={v.cityPackage} onChange={(x) => up({ cityPackage: x })} />
                          <NumberInput label="Extra hour" value={v.extraHour} onChange={(x) => up({ extraHour: x })} />
                          <NumberInput label="Extra km" value={v.extraKm} onChange={(x) => up({ extraKm: x })} />
                          <NumberInput label="Outstation per km" value={v.outstationKm} onChange={(x) => up({ outstationKm: x })} />
                          <NumberInput label="Driver allowance / day" value={v.driverAllowance} onChange={(x) => up({ driverAllowance: x })} placeholder="e.g. 500" />
                        </div>
                      </div>
                      <Toggle label="Featured on home page fleet grid" checked={v.featured} onChange={(x) => up({ featured: x })} />
                    </>
                  )}
                />
              </Panel>
              <Panel title="Rate card terms" text="Bullet points shown under the rate card.">
                <StringList items={draft.rateNotes} onChange={(v) => set('rateNotes', v)} label="Term" />
              </Panel>
            </>
          )}

          {section === 'services' && (
            <Panel title="Services" text="Cards in the “More than a ride” section.">
              <ListEditor
                label="Service"
                items={draft.services}
                onChange={(v) => set('services', v)}
                title={(s) => s.title}
                create={() => ({ id: uid(), title: 'New service', badge: 'New', icon: 'star', description: '', tags: [], image: '' })}
                render={(s, up) => (
                  <>
                    <div className="adm-grid-2">
                      <TextInput label="Title" value={s.title} onChange={(x) => up({ title: x })} />
                      <TextInput label="Badge" value={s.badge} onChange={(x) => up({ badge: x })} />
                      <SelectInput label="Icon" value={s.icon} onChange={(x) => up({ icon: x })} options={iconOptions.map((i) => ({ value: i, label: i }))} />
                      <TagsInput label="Tags" value={s.tags} onChange={(x) => up({ tags: x })} />
                    </div>
                    <TextArea label="Description" value={s.description} onChange={(x) => up({ description: x })} />
                    <ImagePicker label="Card photo" value={s.image} onChange={(x) => up({ image: x })} />
                  </>
                )}
              />
            </Panel>
          )}

          {section === 'about' && (
            <>
              <Panel title="About section">
                <ImagePicker label="Photo" value={draft.about.image} onChange={(v) => setAbout({ image: v })} />
                <div className="adm-grid-2">
                  <TextInput label="Eyebrow" value={draft.about.eyebrow} onChange={(v) => setAbout({ eyebrow: v })} />
                  <TextInput label="Heading" value={draft.about.heading} onChange={(v) => setAbout({ heading: v })} />
                  <TextInput label="Heading accent (italic)" value={draft.about.accent} onChange={(v) => setAbout({ accent: v })} />
                  <TextInput label="Badge value" value={draft.about.badgeValue} onChange={(v) => setAbout({ badgeValue: v })} hint="e.g. 24/7 or 15+" />
                  <TextInput label="Badge label" value={draft.about.badgeLabel} onChange={(v) => setAbout({ badgeLabel: v })} />
                </div>
                <TextArea label="Body text" value={draft.about.body} onChange={(v) => setAbout({ body: v })} rows={4} />
                <TextArea label="Founder's promise (quote)" value={draft.about.promise} onChange={(v) => setAbout({ promise: v })} rows={2} />
              </Panel>
              <Panel title="Why choose us" text="Feature list beside the about photo.">
                <ListEditor
                  label="Feature"
                  items={draft.features}
                  onChange={(v) => set('features', v)}
                  title={(f) => f.title}
                  create={() => ({ id: uid(), icon: 'star', title: 'New feature', text: '' })}
                  render={(f, up) => (
                    <>
                      <div className="adm-grid-2">
                        <TextInput label="Title" value={f.title} onChange={(x) => up({ title: x })} />
                        <SelectInput label="Icon" value={f.icon} onChange={(x) => up({ icon: x })} options={iconOptions.map((i) => ({ value: i, label: i }))} />
                      </div>
                      <TextArea label="Text" value={f.text} onChange={(x) => up({ text: x })} rows={2} />
                    </>
                  )}
                />
              </Panel>
            </>
          )}

          {section === 'routes' && (
            <Panel title="Popular outstation routes" text="Estimates are calculated automatically from each vehicle's per-km rate (minimum 300 km/day + driver allowance).">
              <ListEditor
                label="Route"
                items={draft.routes}
                onChange={(v) => set('routes', v)}
                title={(r) => `Mumbai → ${r.destination} · ${r.distanceKm} km`}
                create={() => ({ id: uid(), destination: 'New destination', distanceKm: 100, duration: '2 hr', note: '' })}
                render={(r, up) => (
                  <div className="adm-grid-2">
                    <TextInput label="Destination" value={r.destination} onChange={(x) => up({ destination: x })} />
                    <NumberInput label="Distance one way (km)" value={r.distanceKm} onChange={(x) => up({ distanceKm: x ?? 0 })} placeholder="km" />
                    <TextInput label="Drive time" value={r.duration} onChange={(x) => up({ duration: x })} />
                    <TextInput label="Short note" value={r.note} onChange={(x) => up({ note: x })} hint="e.g. Hill station" />
                  </div>
                )}
              />
            </Panel>
          )}

          {section === 'faq' && (
            <Panel title="Frequently asked questions">
              <ListEditor
                label="Question"
                items={draft.faqs}
                onChange={(v) => set('faqs', v)}
                title={(f) => f.q}
                create={() => ({ id: uid(), q: 'New question?', a: '' })}
                render={(f, up) => (
                  <>
                    <TextInput label="Question" value={f.q} onChange={(x) => up({ q: x })} />
                    <TextArea label="Answer" value={f.a} onChange={(x) => up({ a: x })} rows={3} />
                  </>
                )}
              />
            </Panel>
          )}

          {section === 'policies' && (
            <Panel title="Policies" text="Cancellation, terms and privacy text. Please review these carefully — they are starting templates.">
              <ListEditor
                label="Policy"
                items={draft.policies}
                onChange={(v) => set('policies', v)}
                title={(p) => p.title}
                create={() => ({ id: uid(), title: 'New policy', body: '' })}
                render={(p, up) => (
                  <>
                    <TextInput label="Title" value={p.title} onChange={(x) => up({ title: x })} />
                    <TextArea label="Policy text" value={p.body} onChange={(x) => up({ body: x })} rows={5} />
                  </>
                )}
              />
            </Panel>
          )}

          {section === 'chatbot' && (
            <Panel title="Chatbot" text="The assistant answers from your live content — rates, routes, address, policies and FAQs — so it stays accurate automatically.">
              <div className="adm-grid-2">
                <TextInput label="Assistant name" value={draft.chatbot.name} onChange={(v) => setChat({ name: v })} />
                <TagsInput label="Quick suggestion buttons" value={draft.chatbot.suggestions} onChange={(v) => setChat({ suggestions: v })} />
              </div>
              <TextArea label="Greeting message" value={draft.chatbot.greeting} onChange={(v) => setChat({ greeting: v })} />
            </Panel>
          )}

          {section === 'backup' && <BackupPanel draft={draft} setDraft={setDraft} resetAll={resetAll} applyRemote={applyRemote} source={source} />}

          {section === 'security' && <SecurityPanel />}
        </div>
      </div>
      {toast && <div className="adm-toast">{toast}</div>}
    </div>
  );
}

function Panel({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="adm-panel">
      <header>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </header>
      <div className="adm-panel-body">{children}</div>
    </section>
  );
}

function StringList({ items, onChange, label }: { items: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <div className="adm-stringlist">
      {items.map((s, i) => (
        <div className="adm-stringlist-row" key={i}>
          <textarea value={s} rows={2} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" className="adm-icon-btn danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
            <X size={15} />
          </button>
        </div>
      ))}
      <button type="button" className="adm-btn adm-btn-add" onClick={() => onChange([...items, ''])}>
        + Add {label.toLowerCase()}
      </button>
    </div>
  );
}

function Overview({ draft, source, cloudStatus, go }: { draft: SiteContent; source: string; cloudStatus: string; go: (s: SectionKey) => void }) {
  const cloud = loadCloudSettings();
  const cloudReady = !!(cloud.url && (cloud.serviceKey || cloud.anonKey));
  const cards: { label: string; value: string | number; to: SectionKey }[] = [
    { label: 'Vehicles in rate card', value: draft.fleet.length, to: 'fleet' },
    { label: 'Services', value: draft.services.length, to: 'services' },
    { label: 'Outstation routes', value: draft.routes.length, to: 'routes' },
    { label: 'FAQs', value: draft.faqs.length, to: 'faq' },
  ];
  return (
    <>
      <div className="adm-stat-grid">
        {cards.map((c) => (
          <button key={c.label} className="adm-stat" onClick={() => go(c.to)}>
            <strong>{c.value}</strong>
            <span>{c.label}</span>
          </button>
        ))}
      </div>
      <Panel title="Publishing status">
        <div className="adm-status-list">
          <div>
            <span className="adm-label">CONTENT SOURCE</span>
            <p>{source === 'cloud' ? 'Cloud (live for all visitors)' : source === 'local' ? 'Saved on this device only' : 'Built-in defaults (nothing saved yet)'}</p>
          </div>
          <div>
            <span className="adm-label">LAST SAVED</span>
            <p>{draft.updatedAt && draft.updatedAt !== '2025-01-01T00:00:00.000Z' ? new Date(draft.updatedAt).toLocaleString('en-IN') : 'Never'}</p>
          </div>
          <div>
            <span className="adm-label">CLOUD SYNC</span>
            <p>{cloudReady ? `Configured · ${cloud.url.replace(/^https?:\/\//, '')}` : 'Not configured'}{cloudStatus ? ` — ${cloudStatus}` : ''}</p>
          </div>
        </div>
        <div className="adm-callout">
          <Wrench size={16} />
          <div>
            <strong>How publishing works</strong>
            <p>
              Edit any section, then press <em>Save changes</em>. Changes are stored instantly in this browser. To make them live for every visitor, connect cloud sync once under{' '}
              <button className="adm-link" onClick={() => go('backup')}>
                Backup & cloud sync
              </button>
              . You can also export a backup file at any time.
            </p>
          </div>
        </div>
      </Panel>
    </>
  );
}

const SQL = `create table if not exists zen_site (
  id text primary key,
  content jsonb not null,
  updated_at timestamptz default now()
);
alter table zen_site enable row level security;
create policy "public read" on zen_site for select using (true);
-- Writes use the service_role key from this admin panel (bypasses RLS). Keep it private.`;

function BackupPanel({ draft, setDraft, resetAll, applyRemote, source }: { draft: SiteContent; setDraft: (c: SiteContent) => void; resetAll: () => void; applyRemote: (c: SiteContent) => void; source: string }) {
  const [cloud, setCloud] = useState<CloudSettings>(() => loadCloudSettings());
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function exportJson() {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `zen-cabs-content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importJson(file?: File) {
    if (!file) return;
    try {
      setDraft(normalize(JSON.parse(await file.text())));
      setMsg('Backup loaded into the editor. Review it, then press Save changes.');
    } catch {
      setMsg('That file is not a valid backup.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function run(label: string, fn: () => Promise<string>) {
    setBusy(true);
    setMsg(`${label}…`);
    try {
      setMsg(await fn());
    } catch (e) {
      setMsg(`${label} failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const saveSettings = () => {
    saveCloudSettings(cloud);
    setMsg('Cloud settings saved on this device.');
  };

  return (
    <>
      <Panel title="Backup & restore" text="Download a copy of all website content, or restore one.">
        <div className="adm-btn-row">
          <button className="adm-btn" onClick={exportJson}>
            <Database size={15} /> Export backup (.json)
          </button>
          <button className="adm-btn" onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importJson(e.target.files?.[0])} />
          <button
            className="adm-btn adm-btn-danger"
            onClick={() => {
              if (window.confirm('Reset ALL content on this device to the built-in defaults? Export a backup first if unsure.')) {
                resetAll();
                setMsg('Content reset to defaults on this device.');
              }
            }}
          >
            Reset to defaults
          </button>
        </div>
      </Panel>
      <Panel title="Cloud sync (make changes live for everyone)" text="This website has no server of its own, so by default edits are saved in your browser. Connect a free Supabase project and every save is published to the cloud, where the public site loads it from.">
        <ol className="adm-steps">
          <li>
            Create a free project at <strong>supabase.com</strong>, open <em>SQL Editor</em> and run the SQL below.
          </li>
          <li>
            In <em>Project Settings → API</em> copy the <strong>Project URL</strong>, <strong>anon public</strong> key and <strong>service_role</strong> key.
          </li>
          <li>Paste them here, save settings, then press “Push to cloud”.</li>
          <li>
            One-time step: the Project URL + anon key must also be embedded in the website build (<code>CLOUD_PUBLIC</code> in <code>src/content/store.tsx</code>) so visitors' browsers know where to load from. {CLOUD_PUBLIC.url ? <strong>✓ Already embedded.</strong> : 'Share those two values with your developer.'}
          </li>
        </ol>
        <pre className="adm-code">{SQL}</pre>
        <div className="adm-grid-2">
          <TextInput label="Project URL" value={cloud.url} onChange={(v) => setCloud({ ...cloud, url: v })} placeholder="https://xxxx.supabase.co" />
          <TextInput label="Table name" value={cloud.table} onChange={(v) => setCloud({ ...cloud, table: v })} />
          <TextInput label="anon public key (read)" value={cloud.anonKey} onChange={(v) => setCloud({ ...cloud, anonKey: v })} type="password" />
          <TextInput label="service_role key (write — stays on this device)" value={cloud.serviceKey} onChange={(v) => setCloud({ ...cloud, serviceKey: v })} type="password" />
        </div>
        <div className="adm-btn-row">
          <button className="adm-btn adm-btn-primary" onClick={saveSettings}>
            Save settings
          </button>
          <button
            className="adm-btn"
            disabled={busy || !cloud.url}
            onClick={() =>
              run('Testing connection', async () => {
                const r = await cloudPull(cloud);
                return r ? `Connected ✓ Cloud content last published ${new Date(r.updatedAt).toLocaleString('en-IN')}.` : 'Connected ✓ No content published yet — press Push to cloud.';
              })
            }
          >
            Test connection
          </button>
          <button
            className="adm-btn"
            disabled={busy || !cloud.url}
            onClick={() =>
              run('Publishing', async () => {
                saveCloudSettings(cloud);
                await cloudPush(cloud, { ...draft, updatedAt: new Date().toISOString() });
                return 'Published to cloud ✓';
              })
            }
          >
            <Cloud size={15} /> Push to cloud
          </button>
          <button
            className="adm-btn"
            disabled={busy || !cloud.url}
            onClick={() =>
              run('Pulling', async () => {
                const r = await cloudPull(cloud);
                if (!r) return 'Nothing in the cloud yet.';
                applyRemote(r);
                setDraft(r);
                return 'Loaded the cloud version into the editor ✓';
              })
            }
          >
            Pull from cloud
          </button>
        </div>
        {msg && <div className="adm-msg">{msg}</div>}
        <small className="adm-hint">Current source: {source}. Uploaded photos are embedded in the content, so keep them reasonable in number — they are compressed automatically on upload.</small>
      </Panel>
    </>
  );
}

function SecurityPanel() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (current !== getPin()) return setMsg('Current PIN is incorrect.');
    if (next.trim().length < 4) return setMsg('New PIN must be at least 4 characters.');
    localStorage.setItem(PIN_KEY, next.trim());
    setCurrent('');
    setNext('');
    setMsg('PIN updated for this device ✓');
  }
  return (
    <Panel title="Admin PIN" text="The PIN protects this panel on this device. It is a convenience lock — real protection of the live website comes from keeping the cloud service key private.">
      <form onSubmit={submit} className="adm-grid-2">
        <TextInput label="Current PIN" type="password" value={current} onChange={setCurrent} />
        <TextInput label="New PIN" type="password" value={next} onChange={setNext} />
        <div className="adm-btn-row">
          <button className="adm-btn adm-btn-primary" type="submit">
            <Lock size={15} /> Update PIN
          </button>
        </div>
      </form>
      {msg && <div className="adm-msg">{msg}</div>}
    </Panel>
  );
}
