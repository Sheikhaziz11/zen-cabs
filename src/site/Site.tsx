import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  Clock3,
  Luggage,
  MapPin,
  Menu,
  Phone,
  Snowflake,
  Users,
  X,
} from 'lucide-react';
import { resolveImage } from '../assets/images';
import { fmtPhone, inr, telLink, todayISO, waLink } from '../content/format';
import { useContent } from '../content/store';
import type { Vehicle } from '../content/types';
import { Icon, Logo, SectionHead, WhatsAppIcon } from './ui';
import { AboutSection, ContactSection, FaqSection, Footer, LocationSection, RatesSection, RoutesSection } from './Sections';
import { AiAssistant, FloatingContact } from './Chatbot';

const NAV = [
  ['Home', '#home'],
  ['Fleet', '#fleet'],
  ['Services', '#services'],
  ['Rate Card', '#rates'],
  ['Routes', '#routes'],
  ['About', '#about'],
  ['Contact', '#contact'],
] as const;

export function Site() {
  return (
    <div className="site">
      <TopBar />
      <Header />
      <main>
        <Hero />
        <BookingSection />
        <FleetSection />
        <ServicesSection />
        <RatesSection />
        <AboutSection />
        <RoutesSection />
        <LocationSection />
        <FaqSection />
        <ContactSection />
      </main>
      <Footer />
      <FloatingContact />
      <AiAssistant />
    </div>
  );
}

function TopBar() {
  const { business: b } = useContent().content;
  return (
    <div className="topbar">
      <div className="container topbar-inner">
        <span className="topbar-note">
          <Clock3 size={12} /> {b.hours}
        </span>
        <span className="topbar-note topbar-loc">
          <MapPin size={12} /> {b.locality}
        </span>
        <div className="topbar-phones">
          <a href={telLink(b.phonePrimary)}>
            <Phone size={12} /> {fmtPhone(b.phonePrimary)}
          </a>
          {b.phoneSecondary && <a href={telLink(b.phoneSecondary)}>{fmtPhone(b.phoneSecondary)}</a>}
        </div>
      </div>
    </div>
  );
}

function Header() {
  const { business: b } = useContent().content;
  const [open, setOpen] = useState(false);
  return (
    <header className="header">
      <div className="container header-inner">
        <Logo />
        <nav className={`nav${open ? ' nav-open' : ''}`} aria-label="Main navigation">
          {NAV.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          <a className="nav-call" href={telLink(b.phonePrimary)}>
            <Phone size={15} /> {fmtPhone(b.phonePrimary)}
          </a>
        </nav>
        <a href="#book" className="header-cta">
          BOOK A RIDE <ArrowUpRight size={16} strokeWidth={2.4} />
        </a>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </header>
  );
}

const shortName = (v: Vehicle) => v.name.replace(/^(Maruti|Toyota|Suzuki|Hyundai|Kia|Force|Mahindra)\s+/i, '').replace(/\s*\(.*\)/, '');

function Hero() {
  const { content } = useContent();
  const { hero, business: b, fleet, stats } = content;
  const chips = useMemo(() => {
    const sedan = fleet.find((v) => v.category === 'Sedan' && v.cityPackage);
    const crysta = fleet.find((v) => /crysta/i.test(v.name) && v.cityPackage) ?? fleet.find((v) => v.category === 'SUV' && v.cityPackage);
    const mpv = fleet.find((v) => v.category === 'SUV' && v.cityPackage && v.id !== crysta?.id);
    return [sedan, mpv, crysta].filter((v): v is Vehicle => !!v);
  }, [fleet]);

  return (
    <section className="hero" id="home" aria-label={`${b.name} introduction`}>
      <div className="hero-media" style={{ backgroundImage: `url(${resolveImage(hero.image)})` }} />
      <div className="hero-shade" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <div className="kicker kicker--light">
            <span className="kicker-line" />
            {hero.kicker}
          </div>
          <h1 className="hero-title">
            {hero.title}
            <span>.</span>
          </h1>
          <p className="hero-headline">
            {hero.headline} <em>{hero.accent}</em>
          </p>
          <p className="hero-desc">{hero.description}</p>
          <div className="hero-actions">
            <a href="#book" className="btn btn-yellow">
              BOOK YOUR RIDE <ArrowUpRight size={18} />
            </a>
            <a href={waLink(b.whatsapp, `Hello ${b.name}, I would like to book a cab.`)} target="_blank" rel="noreferrer" className="btn btn-glass">
              <WhatsAppIcon size={18} className="wa-green" /> WHATSAPP
            </a>
            <a href="#rates" className="text-link text-link--light">
              View rate card <ArrowRight size={16} />
            </a>
          </div>
          {hero.showRateChips && chips.length > 0 && (
            <div className="hero-chips">
              {chips.map((v) => (
                <div key={v.id} className="hero-chip">
                  <strong>{v.cityPackage ? inr(v.cityPackage) : 'On request'}</strong>
                  <span>{shortName(v)} · 8 hr / 80 km</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <aside className="hero-card">
          <span className="hero-card-label">CALL TO BOOK</span>
          <a href={telLink(b.phonePrimary)} className="hero-card-phone">
            {fmtPhone(b.phonePrimary)}
          </a>
          {b.phoneSecondary && (
            <a href={telLink(b.phoneSecondary)} className="hero-card-phone hero-card-phone--alt">
              {fmtPhone(b.phoneSecondary)}
            </a>
          )}
          <div className="hero-card-meta">
            <span>
              <Clock3 size={14} /> {b.hours}
            </span>
            <span>
              <MapPin size={14} /> {b.locality}
            </span>
          </div>
          <a href="#book" className="hero-card-link">
            Get an instant quote <ArrowDown size={15} />
          </a>
        </aside>
      </div>
      {stats.length > 0 && (
        <div className="hero-stats">
          <div className="container hero-stats-inner">
            {stats.map((s) => (
              <div key={s.id}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

const TRIP_TYPES = ['Local package', 'Airport transfer', 'Outstation', 'Wedding / Event'] as const;

function BookingSection() {
  const { content } = useContent();
  const { business: b, fleet } = content;
  const [trip, setTrip] = useState<(typeof TRIP_TYPES)[number]>('Local package');
  const [form, setForm] = useState({ name: '', phone: '', pickup: '', drop: '', date: '', time: '', vehicle: 'Any vehicle', pax: '' });
  const [error, setError] = useState('');
  const update = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.pickup.trim() || !form.drop.trim() || !form.date) {
      setError('Please add your pickup, destination and travel date.');
      return;
    }
    setError('');
    const lines = [
      `Hello ${b.name}, I would like to book a cab.`,
      `Trip: ${trip}`,
      form.name && `Name: ${form.name}`,
      form.phone && `Phone: ${form.phone}`,
      `Pickup: ${form.pickup}`,
      `Drop: ${form.drop}`,
      `Date & time: ${form.date}${form.time ? ` ${form.time}` : ''}`,
      `Vehicle: ${form.vehicle}`,
      form.pax && `Passengers: ${form.pax}`,
    ].filter(Boolean);
    window.open(waLink(b.whatsapp, lines.join('\n')), '_blank', 'noopener,noreferrer');
  }

  return (
    <section className="section section--cream booking" id="book">
      <div className="container booking-layout">
        <div className="booking-intro">
          <span className="eyebrow">LET'S GET MOVING</span>
          <h2>
            Where can we
            <br />
            <em>take you?</em>
          </h2>
          <p>Tell us your plans and we will confirm a fixed fare on WhatsApp within minutes.</p>
          <ul className="booking-perks">
            <li>No advance to enquire</li>
            <li>Fare confirmed before pickup</li>
            <li>Driver details shared in advance</li>
          </ul>
        </div>
        <div className="booking-panel">
          <div className="booking-tabs" role="tablist" aria-label="Trip type">
            {TRIP_TYPES.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={trip === t} className={trip === t ? 'active' : ''} onClick={() => setTrip(t)}>
                {t}
              </button>
            ))}
          </div>
          <form className="booking-form" onSubmit={submit}>
            <label className="field">
              <span>YOUR NAME</span>
              <div>
                <Users size={17} />
                <input value={form.name} onChange={update('name')} placeholder="Full name" />
              </div>
            </label>
            <label className="field">
              <span>PHONE</span>
              <div>
                <Phone size={17} />
                <input value={form.phone} onChange={update('phone')} placeholder="+91 XXXXX XXXXX" inputMode="tel" />
              </div>
            </label>
            <label className="field">
              <span>PICKUP LOCATION</span>
              <div>
                <MapPin size={17} />
                <input value={form.pickup} onChange={update('pickup')} placeholder="Area or full address" />
              </div>
            </label>
            <label className="field">
              <span>{trip === 'Outstation' ? 'DESTINATION CITY' : 'DROP LOCATION'}</span>
              <div>
                <MapPin size={17} />
                <input value={form.drop} onChange={update('drop')} placeholder={trip === 'Airport transfer' ? 'Airport terminal or address' : 'Where to?'} />
              </div>
            </label>
            <label className="field">
              <span>TRAVEL DATE</span>
              <div>
                <CalendarDays size={17} />
                <input type="date" min={todayISO()} value={form.date} onChange={update('date')} />
              </div>
            </label>
            <label className="field">
              <span>PICKUP TIME</span>
              <div>
                <Clock3 size={17} />
                <input type="time" value={form.time} onChange={update('time')} />
              </div>
            </label>
            <label className="field">
              <span>VEHICLE</span>
              <div>
                <CarFront size={18} />
                <select value={form.vehicle} onChange={update('vehicle')}>
                  <option>Any vehicle</option>
                  {fleet.map((v) => (
                    <option key={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
            </label>
            <label className="field">
              <span>PASSENGERS</span>
              <div>
                <Users size={17} />
                <input value={form.pax} onChange={update('pax')} placeholder="e.g. 4" inputMode="numeric" />
              </div>
            </label>
            <button type="submit" className="btn btn-dark booking-submit">
              <WhatsAppIcon size={18} className="wa-green" /> GET QUOTE ON WHATSAPP <ArrowUpRight size={18} />
            </button>
          </form>
          <div className="booking-note">
            <span className={error ? 'is-error' : ''}>{error || 'No payment required to enquire. We confirm your quote personally.'}</span>
            <a href={telLink(b.phonePrimary)}>
              Or call {fmtPhone(b.phonePrimary)} <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function FleetSection() {
  const { content } = useContent();
  const { fleet, business: b } = content;
  const categories = useMemo(() => Array.from(new Set(fleet.map((v) => v.category))), [fleet]);
  const [filter, setFilter] = useState('Featured');
  const shown = useMemo(() => {
    const list = filter === 'Featured' ? fleet.filter((v) => v.featured) : filter === 'All' ? fleet : fleet.filter((v) => v.category === filter);
    return list.length ? list : fleet;
  }, [fleet, filter]);

  return (
    <section className="section section--white fleet" id="fleet">
      <div className="container">
        <SectionHead
          eyebrow="THE RIGHT RIDE FOR EVERY ROAD"
          title="Meet your"
          accent="next ride."
          text="From compact sedans to 17-seater luxury vans — every vehicle is company-maintained, air-conditioned and driven by a professional chauffeur."
        />
        <div className="filter-chips" role="tablist" aria-label="Filter fleet">
          {['Featured', ...categories, 'All'].map((c) => (
            <button key={c} type="button" role="tab" aria-selected={filter === c} className={filter === c ? 'active' : ''} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="fleet-grid">
          {shown.map((v) => (
            <article className="fleet-card" key={v.id}>
              <div className="fleet-media">
                <img src={resolveImage(v.image)} alt={v.name} loading="lazy" />
                <span className="fleet-cat">{v.category}</span>
                {v.featured && <span className="fleet-pop">POPULAR</span>}
              </div>
              <div className="fleet-body">
                <h3>{v.name}</h3>
                <p>{v.highlights}</p>
                <div className="fleet-specs">
                  <span>
                    <Users size={14} /> {v.seats}
                  </span>
                  <span>
                    <Luggage size={14} /> {v.bags}
                  </span>
                  <span>
                    <Snowflake size={14} /> AC
                  </span>
                </div>
                <div className="fleet-price">
                  <div>
                    <small>LOCAL 8 HR / 80 KM</small>
                    <strong>{v.cityPackage ? inr(v.cityPackage) : 'Call for rate'}</strong>
                    {v.extraKm && v.extraHour ? (
                      <em>
                        + ₹{v.extraKm}/km · ₹{v.extraHour}/hr extra
                      </em>
                    ) : (
                      <em>Best price on request</em>
                    )}
                  </div>
                  <a className="btn btn-dark btn-sm" href={waLink(b.whatsapp, `Hello ${b.name}, I would like to book the ${v.name}.`)} target="_blank" rel="noreferrer">
                    BOOK <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="fleet-footnote">
          Photographs represent vehicle categories; exact make, model and colour depend on availability.{' '}
          <a href="#rates">
            See the complete rate card <ArrowRight size={13} />
          </a>
        </p>
      </div>
    </section>
  );
}

function ServicesSection() {
  const { content } = useContent();
  const { services, business: b } = content;
  return (
    <section className="section section--dark services" id="services">
      <div className="container">
        <SectionHead
          tone="dark"
          eyebrow="WHAT WE OFFER"
          title="More than"
          accent="a ride."
          text="Comprehensive car rental for airport transfers, local travel, corporate movement, weddings and long-distance tours across the Mumbai Metropolitan Region."
        />
        <div className="service-grid">
          {services.map((s) => (
            <article className="service-card" key={s.id}>
              <div className="service-media">
                {s.image ? <img src={resolveImage(s.image)} alt={s.title} loading="lazy" /> : <div className="service-media-fallback" />}
                <span className="service-badge">{s.badge}</span>
              </div>
              <div className="service-body">
                <div className="service-icon">
                  <Icon name={s.icon} size={19} />
                </div>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
                {s.tags.length > 0 && (
                  <div className="tag-row">
                    {s.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                )}
                <a href={waLink(b.whatsapp, `Hello ${b.name}, I would like to enquire about ${s.title}.`)} target="_blank" rel="noreferrer" className="service-link">
                  Enquire <ArrowUpRight size={15} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
