import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon, Link2, Trash2, Upload, X } from 'lucide-react';
import { assetLabels, assetMap, resolveImage } from '../assets/images';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="adm-field">
      <span className="adm-label">{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function TextInput({ label, value, onChange, placeholder, hint, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; type?: string }) {
  return (
    <Field label={label} hint={hint}>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function TextArea({ label, value, onChange, rows = 3, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <textarea value={value} rows={rows} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function NumberInput({ label, value, onChange, hint, placeholder = 'Blank = on request' }: { label: string; value: number | null; onChange: (v: number | null) => void; hint?: string; placeholder?: string }) {
  return (
    <Field label={label} hint={hint}>
      <input type="number" min={0} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value === '' ? null : Math.max(0, Number(e.target.value)))} />
    </Field>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="adm-toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="adm-toggle-track">
        <span className="adm-toggle-thumb" />
      </span>
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

export function SelectInput({ label, value, onChange, options, hint }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Comma separated list that commits on blur so typing commas feels natural. */
export function TagsInput({ label, value, onChange, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string }) {
  const [text, setText] = useState(value.join(', '));
  useEffect(() => setText(value.join(', ')), [value]);
  const commit = () =>
    onChange(
      text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );
  return (
    <Field label={label} hint={hint ?? 'Separate items with commas'}>
      <input value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
    </Field>
  );
}

/** Resize + compress an uploaded photo so it stays small enough for browser storage. */
export async function compressImage(file: File, maxWidth = 1280, quality = 0.8): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not read image'));
      i.src = url;
    });
    const scale = Math.min(1, maxWidth / img.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const sizeLabel = (ref: string) => (ref.startsWith('data:') ? `${Math.round((ref.length * 3) / 4 / 1024)} KB uploaded` : ref.startsWith('asset:') ? assetLabels[ref.slice(6)] ?? 'Built-in image' : ref ? 'External URL' : 'No image');

export function ImagePicker({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlMode, setUrlMode] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const src = resolveImage(value);

  async function onFile(file?: File) {
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      onChange(await compressImage(file));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="adm-field">
      <span className="adm-label">{label}</span>
      <div className="adm-image">
        <div className="adm-image-preview">{src ? <img src={src} alt="" /> : <ImageIcon size={26} />}</div>
        <div className="adm-image-controls">
          <div className="adm-image-buttons">
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload size={14} /> {busy ? 'Processing…' : 'Upload photo'}
            </button>
            <select className="adm-select-sm" value={value.startsWith('asset:') ? value : ''} onChange={(e) => e.target.value && onChange(e.target.value)}>
              <option value="">Built-in image…</option>
              {Object.keys(assetMap).map((k) => (
                <option key={k} value={`asset:${k}`}>
                  {assetLabels[k] ?? k}
                </option>
              ))}
            </select>
            <button type="button" className="adm-btn adm-btn-sm adm-btn-ghost" onClick={() => setUrlMode(!urlMode)}>
              <Link2 size={14} /> URL
            </button>
            {value && (
              <button type="button" className="adm-btn adm-btn-sm adm-btn-ghost" onClick={() => onChange('')} aria-label="Remove image">
                <X size={14} />
              </button>
            )}
          </div>
          {urlMode && (
            <div className="adm-url-row">
              <input value={url} placeholder="https://…/photo.jpg" onChange={(e) => setUrl(e.target.value)} />
              <button
                type="button"
                className="adm-btn adm-btn-sm"
                onClick={() => {
                  if (url.trim()) onChange(url.trim());
                  setUrl('');
                  setUrlMode(false);
                }}
              >
                Use
              </button>
            </div>
          )}
          <small>
            {sizeLabel(value)}
            {hint ? ` · ${hint}` : ''}
            {err && <span className="adm-error"> {err}</span>}
          </small>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  );
}

export function ListEditor<T extends { id: string }>({
  items,
  onChange,
  render,
  create,
  label,
  title,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
  create: () => T;
  label: string;
  title: (item: T) => string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="adm-list">
      {items.map((item, i) => {
        const open = openId === item.id;
        return (
          <div className={`adm-list-item${open ? ' open' : ''}`} key={item.id}>
            <div className="adm-list-head">
              <button type="button" className="adm-list-title" onClick={() => setOpenId(open ? null : item.id)}>
                <span className="adm-list-index">{i + 1}</span>
                {title(item) || `Untitled ${label.toLowerCase()}`}
                {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              <div className="adm-list-actions">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                  <ChevronUp size={15} />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">
                  <ChevronDown size={15} />
                </button>
                <button
                  type="button"
                  className="danger"
                  aria-label="Delete"
                  onClick={() => {
                    if (window.confirm(`Delete "${title(item)}"?`)) onChange(items.filter((x) => x.id !== item.id));
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            {open && <div className="adm-list-body">{render(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))))}</div>}
          </div>
        );
      })}
      <button
        type="button"
        className="adm-btn adm-btn-add"
        onClick={() => {
          const n = create();
          onChange([...items, n]);
          setOpenId(n.id);
        }}
      >
        + Add {label.toLowerCase()}
      </button>
    </div>
  );
}
