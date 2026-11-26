export type VehicleCategory = 'Hatchback' | 'Sedan' | 'SUV' | 'Luxury SUV' | 'Tempo Traveller';

export const VEHICLE_CATEGORIES: VehicleCategory[] = ['Hatchback', 'Sedan', 'SUV', 'Luxury SUV', 'Tempo Traveller'];

export interface Vehicle {
  id: string;
  name: string;
  category: VehicleCategory;
  seats: string;
  bags: string;
  image: string;
  /** Local package fare for 8 hours / 80 km. `null` = call for rate. */
  cityPackage: number | null;
  extraHour: number | null;
  extraKm: number | null;
  /** Outstation per-km rate. `null` = on request. */
  outstationKm: number | null;
  driverAllowance: number | null;
  featured: boolean;
  highlights: string;
}

export interface Service {
  id: string;
  title: string;
  badge: string;
  icon: string;
  description: string;
  tags: string[];
  image: string;
}

export interface Feature {
  id: string;
  icon: string;
  title: string;
  text: string;
}

export interface RouteInfo {
  id: string;
  destination: string;
  distanceKm: number;
  duration: string;
  note: string;
}

export interface Faq {
  id: string;
  q: string;
  a: string;
}

export interface Policy {
  id: string;
  title: string;
  body: string;
}

export interface Stat {
  id: string;
  value: string;
  label: string;
}

export interface Business {
  name: string;
  tagline: string;
  /** Square logo image reference (uploaded data URL / URL). Empty = built-in vector logo. */
  logo: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsapp: string;
  email: string;
  address: string;
  locality: string;
  mapQuery: string;
  hours: string;
  founder: string;
  founderTitle: string;
  serviceAreas: string[];
  instagram: string;
  facebook: string;
}

export interface SiteContent {
  version: number;
  updatedAt: string;
  business: Business;
  hero: {
    kicker: string;
    title: string;
    headline: string;
    accent: string;
    description: string;
    image: string;
    showRateChips: boolean;
  };
  stats: Stat[];
  fleet: Vehicle[];
  rateNotes: string[];
  services: Service[];
  about: {
    eyebrow: string;
    heading: string;
    accent: string;
    body: string;
    image: string;
    badgeValue: string;
    badgeLabel: string;
    promise: string;
  };
  features: Feature[];
  routes: RouteInfo[];
  faqs: Faq[];
  policies: Policy[];
  chatbot: {
    name: string;
    greeting: string;
    suggestions: string[];
  };
}
