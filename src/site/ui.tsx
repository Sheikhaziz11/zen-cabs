import {
  Briefcase,
  Building2,
  Camera,
  CarFront,
  Clock3,
  Headphones,
  Heart,
  IndianRupee,
  MapPin,
  Mountain,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { resolveImage } from '../assets/images';
import { useContent } from '../content/store';

export const iconMap: Record<string, LucideIcon> = {
  plane: Plane,
  mountain: Mountain,
  briefcase: Briefcase,
  building: Building2,
  heart: Heart,
  camera: Camera,
  car: CarFront,
  clock: Clock3,
  sparkles: Sparkles,
  rupee: IndianRupee,
  map: MapPin,
  headphones: Headphones,
  shield: ShieldCheck,
  users: Users,
  star: Star,
};

export const iconOptions = Object.keys(iconMap);

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const C = iconMap[name] ?? Star;
  return <C size={size} />;
}

/* ------------------------------------------------------------------ */
/*  Brand                                                              */
/* ------------------------------------------------------------------ */

export const WORDMARK_TAGLINE = 'PREMIUM CAB SERVICE';
export const BRAND_YELLOW = '#F8C70A';
const INK = '#121311';

/** Official WhatsApp glyph (Simple Icons, CC0). Colour comes from `currentColor`. */
export function WhatsAppIcon({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

/** Sweeping coupe silhouette from the ZEN logo. Drawn in a 320 × 140 box. */
function CarArt({ ink, light, bg }: { ink: string; light: string; bg: string }) {
  return (
    <g fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
      <path d="M 14 98 C 50 76, 90 44, 148 38 C 196 33, 236 44, 268 62 C 288 73, 304 80, 316 86" strokeWidth="8" />
      <path d="M 2 100 C 16 90, 30 84, 52 82" strokeWidth="4" />
      <path d="M 6 106 C 60 98, 130 96, 200 98 C 250 100, 290 104, 310 110" strokeWidth="6" />
      <path d="M 230 72 C 260 78, 290 86, 312 96" strokeWidth="4" />
      <path d="M 274 96 C 290 97, 304 100, 314 104" strokeWidth="3" />
      <path d="M 98 80 C 118 60, 142 52, 166 50 C 192 48, 216 56, 236 70 C 220 72, 200 72, 186 72 L 176 72 C 150 72, 120 76, 98 80 Z" fill={ink} stroke="none" />
      <path d="M 164 51 L 160 72" stroke={bg} strokeWidth="4" />
      <path d="M 36 86 C 70 60, 105 38, 150 32" stroke={light} strokeWidth="2.5" />
      <path d="M 112 70 C 124 62, 138 57, 152 55" stroke={light} strokeWidth="2" />
      <path d="M 262 84 C 280 82, 298 86, 312 92 C 298 93, 282 92, 262 90 Z" fill={light} strokeWidth="1.5" />
    </g>
  );
}

/** "ZEN" letterforms (geometric caps, white speed-cut on the Z). Drawn in a 320 × 100 box. */
function ZenLetters({ ink, light }: { ink: string; light: string }) {
  return (
    <g fill={ink}>
      <polygon points="14,15 118,15 118,26 46,74 118,74 118,85 8,85 8,75 82,26 14,26" />
      <polygon points="20,78 70,42 74,42 24,78" fill={light} />
      <rect x="146" y="15" width="12" height="70" />
      <rect x="146" y="15" width="66" height="12" />
      <rect x="146" y="44" width="56" height="12" />
      <rect x="146" y="73" width="66" height="12" />
      <rect x="236" y="15" width="12" height="70" />
      <rect x="300" y="15" width="12" height="70" />
      <polygon points="236,15 252,15 312,85 296,85" />
    </g>
  );
}

/** Stand-alone car glyph, e.g. for decorative watermarks. */
export function CarGlyph({ className, ink = INK, light = '#fff', bg = BRAND_YELLOW }: { className?: string; ink?: string; light?: string; bg?: string }) {
  return (
    <svg viewBox="0 0 320 140" className={className} aria-hidden="true" focusable="false">
      <CarArt ink={ink} light={light} bg={bg} />
    </svg>
  );
}

/** Vector recreation of the ZEN square logo. `compact` drops the tagline for small sizes. */
export function ZenMark({ compact = false, title = 'Zen Cabs logo' }: { compact?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={title}>
      <rect width="200" height="200" fill={BRAND_YELLOW} />
      {compact ? (
        <>
          <g transform="translate(10 40) scale(0.5625)">
            <CarArt ink={INK} light="#fff" bg={BRAND_YELLOW} />
          </g>
          <g transform="translate(28 122) scale(0.45)">
            <ZenLetters ink={INK} light="#fff" />
          </g>
        </>
      ) : (
        <>
          <g transform="translate(20 32) scale(0.5)">
            <CarArt ink={INK} light="#fff" bg={BRAND_YELLOW} />
          </g>
          <g transform="translate(20 96) scale(0.5)">
            <ZenLetters ink={INK} light="#fff" />
          </g>
          <text x="100" y="164" textAnchor="middle" fontFamily="'DM Sans', 'Montserrat', sans-serif" fontSize="9.2" fontWeight="600" letterSpacing="2.2" fill={INK}>
            {WORDMARK_TAGLINE}
          </text>
        </>
      )}
    </svg>
  );
}

/** Square brand mark: the uploaded logo (Admin → Business info) or the built-in vector. */
export function BrandMark({ size = 48, compact = true, className = '' }: { size?: number; compact?: boolean; className?: string }) {
  const { business } = useContent().content;
  const src = resolveImage(business.logo);
  return (
    <span className={`brand-mark ${className}`.trim()} style={{ width: size, height: size }}>
      {src ? <img src={src} alt={`${business.name} logo`} /> : <ZenMark compact={compact} title={`${business.name} logo`} />}
    </span>
  );
}

export function Logo({ light = false, size = 48 }: { light?: boolean; size?: number }) {
  const { business } = useContent().content;
  const [first = 'ZEN', ...rest] = business.name.trim().split(' ');
  return (
    <a href="#home" className={`logo${light ? ' logo-light' : ''}`} aria-label={`${business.name} home`}>
      <BrandMark size={size} />
      <span className="logo-text">
        <strong>
          {first.toUpperCase()}
          <span>{rest.join(' ').toUpperCase()}</span>
        </strong>
        <small>{WORDMARK_TAGLINE}</small>
      </span>
    </a>
  );
}

export function SectionHead({
  eyebrow,
  title,
  accent,
  text,
  align = 'split',
  tone = 'light',
}: {
  eyebrow: string;
  title: string;
  accent: string;
  text?: string;
  align?: 'split' | 'center';
  tone?: 'light' | 'dark';
}) {
  return (
    <div className={`section-head section-head--${align} section-head--${tone}`}>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>
          {title}
          <br />
          <em>{accent}</em>
        </h2>
      </div>
      {text && <p>{text}</p>}
    </div>
  );
}

export const categoryClass = (category: string) =>
  `type-badge type-${category.toLowerCase().replace(/[^a-z]+/g, '-')}`;
