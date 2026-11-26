// Built-in imagery. Everything here is imported so Vite inlines it into the single-file build.
import hero from './zen-hero.jpg';
import hatchback from './fleet-hatchback.jpg';
import sedan from './fleet-sedan.jpg';
import innova from './fleet-suv.jpg';
import traveller from './fleet-traveller.jpg';
import mpv from './fleet-mpv.jpg';
import luxurySuv from './fleet-luxury-suv.jpg';
import thar from './fleet-thar.jpg';
import urbania from './fleet-urbania.jpg';

export const assetMap: Record<string, string> = {
  hero,
  hatchback,
  sedan,
  mpv,
  innova,
  luxurySuv,
  thar,
  traveller,
  urbania,
};

export const assetLabels: Record<string, string> = {
  hero: 'Hero – white MPV on coastal road',
  hatchback: 'Hatchback (white)',
  sedan: 'Sedan (white)',
  mpv: 'Compact MPV – Ertiga / Carens style',
  innova: 'Innova style MPV',
  luxurySuv: 'Luxury SUV – Fortuner style',
  thar: '4×4 off-roader – Thar style',
  traveller: 'Tempo Traveller 12 seater',
  urbania: 'Luxury van 17 seater',
};

/** Resolve a stored image reference: `asset:key`, a data URL, or an http(s) URL. */
export function resolveImage(ref: string | undefined | null): string {
  if (!ref) return '';
  if (ref.startsWith('asset:')) return assetMap[ref.slice(6)] ?? '';
  return ref;
}
