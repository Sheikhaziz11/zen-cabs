import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  AtSign,
  Calculator,
  Clock3,
  Globe,
  Mail,
  MapPin,
  Minus,
  Navigation,
  Phone,
  Plus,
  Route as RouteIcon,
  ShieldCheck,
} from 'lucide-react';
import { resolveImage } from '../assets/images';
import { fmtPhone, inr, telLink, waLink } from '../content/format';
import { useContent } from '../content/store';
import type { Business, RouteInfo, Vehicle } from '../content/types';
import { BrandMark, CarGlyph, categoryClass, Icon, SectionHead, WhatsAppIcon } from './ui';

const MIN_KM_PER_DAY = 300;

export function estimateRoundTrip(v: Vehicle, distanceKm: number) {
  if (!v.outstationKm) return null;
  const days = Math.max(1, Math.ceil((distanceKm * 2) / MIN_KM_PER_DAY));
  const billable = Math.max(distanceKm * 2, days * MIN_KM_PER_DAY);
  return { days, billable, total: billable * v.outstationKm + days * (v.driverAllowance ?? 0) };
}

/* ---------------------------------- RATES ---------------------------------- */

export function RatesSection() {
  const { content } = useContent();
  const { fleet, rateNotes, business: b } = content;
  return (
    <section className="section section--cream rates" id="rates">
      <div className="container">
        <SectionHead
          eyebrow="TRANSPARENT PRICING"
          title="Complete"
          accent="rate card."
          text="No hidden charges. Exact fares shared before every booking, with extra km and extra hour clearly defined for every vehicle."
        />
        <div className="rate-card">
          <div className="rate-table-wrap">
            <table className="rate-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Type</th>
                  <th>Seats</th>
                  <th>Local · 8 hr / 80 km</th>
                  <th>Extra hour</th>
                  <th>Extra km</th>
                  <th>Outstation</th>
                  <th aria-label="Book" />
                </tr>
              </thead>
              <tbody>
                {fleet.map((v) => (
                  <tr key={v.id}>
                    <td className="rate-vehicle">{v.name}</td>
                    <td>
                      <span className={categoryClass(v.category)}>{v.category}</span>
                    </td>
                    <td className="rate-muted">{v.seats}</td>
                    <td className="rate-price">{v.cityPackage ? inr(v.cityPackage) : <span className="rate-call">Call for rate</span>}</td>
                    <td className="rate-muted">{v.extraHour ? inr(v.extraHour) : '—'}</td>
                    <td className="rate-muted">{v.extraKm ? inr(v.extraKm) : '—'}</td>
                    <td className="rate-muted">{v.outstationKm ? `₹${v.outstationKm}/km + ₹${v.driverAllowance ?? 0} DA` : 'On request'}</td>
                    <td>
                      <a className="rate-book" href={waLink(b.whatsapp, `Hello ${b.name}, please share a quote for the ${v.name}.`)} target="_blank" rel="noreferrer" aria-label={`Book ${v.name}`}>
                        <ArrowUpRight size={16} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="rate-contact-note">For other cars, please contact us.</p>
        </div>
        <div className="rates-lower">
          <div className="rate-terms">
            <h3>
              <ShieldCheck size={18} /> Terms & inclusions
            </h3>
            <ul>
              {rateNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
            <div className="rate-areas">
              <span>SERVICE AREAS</span>
              <p>{b.serviceAreas.join(' · ')}</p>
            </div>
          </div>
          <FareEstimator fleet={fleet} business={b} />
        </div>
      </div>
    </section>
  );
}

function FareEstimator({ fleet, business: b }: { fleet: Vehicle[]; business: Business }) {
  const rated = useMemo(() => fleet.filter((v) => v.cityPackage || v.outstationKm), [fleet]);
  const [vehicleId, setVehicleId] = useState('');
  const [mode, setMode] = useState<'local' | 'outstation'>('local');
  const [pkg, setPkg] = useState<'8/80' | '12/120'>('8/80');
  const [extraHours, setExtraHours] = useState(0);
  const [extraKms, setExtraKms] = useState(0);
  const [days, setDays] = useState(1);
  const [km, setKm] = useState(300);
  const v = rated.find((x) => x.id === vehicleId) ?? rated[0];
  if (!v) return null;

  const lines: { label: string; amount: number }[] = [];
  if (mode === 'local') {
    if (v.cityPackage) {
      if (pkg === '8/80') {
        lines.push({ label: 'Base package · 8 hr / 80 km', amount: v.cityPackage });
      } else if (v.extraHour && v.extraKm) {
        lines.push({ label: 'Base package · 12 hr / 120 km', amount: v.cityPackage + 4 * v.extraHour + 40 * v.extraKm });
      } else {
        lines.push({ label: '12 hr / 120 km package', amount: v.cityPackage });
      }
    }
    if (extraHours > 0 && v.extraHour) lines.push({ label: `${extraHours} extra hr × ₹${v.extraHour}`, amount: extraHours * v.extraHour });
    if (extraKms > 0 && v.extraKm) lines.push({ label: `${extraKms} extra km × ₹${v.extraKm}`, amount: extraKms * v.extraKm });
  } else if (v.outstationKm) {
    const safeDays = Math.max(1, days);
    const minKm = MIN_KM_PER_DAY * safeDays;
    const billable = Math.max(km, minKm);
    lines.push({ label: `${billable} km × ₹${v.outstationKm}/km${billable > km ? ` (min ${minKm} km)` : ''}`, amount: billable * v.outstationKm });
    if (v.driverAllowance) lines.push({ label: `Driver allowance · ${safeDays} day${safeDays > 1 ? 's' : ''} × ₹${v.driverAllowance}`, amount: safeDays * v.driverAllowance });
  }
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const available = mode === 'local' ? !!v.cityPackage : !!v.outstationKm;
  const num = (set: (n: number) => void) => (e: { target: { value: string } }) => set(Math.max(0, Number(e.target.value) || 0));
  const summary =
    mode === 'local'
      ? `Local package · ${extraHours} extra hr · ${extraKms} extra km`
      : `Outstation · ${Math.max(1, days)} day(s) · approx ${km} km`;

  return (
    <div className="estimator">
      <div className="estimator-head">
        <div className="estimator-icon">
          <Calculator size={18} />
        </div>
        <div>
          <h3>Fare estimator</h3>
          <p>Instant estimate from our published rates.</p>
        </div>
      </div>
      <div className="estimator-tabs">
        <button type="button" className={mode === 'local' ? 'active' : ''} onClick={() => setMode('local')}>
          Local package
        </button>
        <button type="button" className={mode === 'outstation' ? 'active' : ''} onClick={() => setMode('outstation')}>
          Outstation
        </button>
      </div>
      <label className="est-field">
        <span>Vehicle</span>
        <select value={v.id} onChange={(e) => setVehicleId(e.target.value)}>
          {rated.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {mode === 'local' ? (
        <div className="est-grid">
          <label className="est-field est-field--full">
            <span>Package</span>
            <div className="est-pkg-toggle">
              <button type="button" className={pkg === '8/80' ? 'active' : ''} onClick={() => setPkg('8/80')}>
                8 hr / 80 km
              </button>
              <button type="button" className={pkg === '12/120' ? 'active' : ''} onClick={() => setPkg('12/120')}>
                12 hr / 120 km
              </button>
            </div>
          </label>
          <label className="est-field">
            <span>Extra hours</span>
            <input type="number" min={0} value={extraHours} onChange={num(setExtraHours)} />
          </label>
          <label className="est-field">
            <span>Extra km</span>
            <input type="number" min={0} value={extraKms} onChange={num(setExtraKms)} />
          </label>
        </div>
      ) : (
        <div className="est-grid">
          <label className="est-field">
            <span>Days</span>
            <input type="number" min={1} value={days} onChange={num(setDays)} />
          </label>
          <label className="est-field">
            <span>Total km (round trip)</span>
            <input type="number" min={0} step={10} value={km} onChange={num(setKm)} />
          </label>
        </div>
      )}
      {available ? (
        <>
          <ul className="est-lines">
            {lines.map((l) => (
              <li key={l.label}>
                <span>{l.label}</span>
                <strong>{inr(l.amount)}</strong>
              </li>
            ))}
          </ul>
          <div className="est-total">
            <span>Estimated fare</span>
            <strong>{inr(total)}</strong>
          </div>
          <p className="est-note">Tolls, parking and permits extra at actuals. Final fare is confirmed on WhatsApp.</p>
        </>
      ) : (
        <p className="est-note est-note--empty">{v.name} is priced on request for this trip type — message us for the best rate.</p>
      )}
      <a
        className="btn btn-yellow btn-block"
        target="_blank"
        rel="noreferrer"
        href={waLink(b.whatsapp, `Hello ${b.name}, please confirm this quote.\nVehicle: ${v.name}\n${summary}${available ? `\nEstimated: ${inr(total)}` : ''}`)}
      >
        CONFIRM THIS QUOTE <ArrowUpRight size={17} />
      </a>
    </div>
  );
}

/* ---------------------------------- ABOUT ---------------------------------- */

export function AboutSection() {
  const { content } = useContent();
  const { about, features, business: b } = content;
  return (
    <section className="section section--white about" id="about">
      <div className="container about-layout">
        <div className="about-visual">
          <div className="about-photo">
            {about.image ? <img src={resolveImage(about.image)} alt={`${b.name} chauffeur service`} loading="lazy" /> : <div className="about-photo-fallback" />}
          </div>
          <div className="about-badge">
            <strong>{about.badgeValue}</strong>
            <span>{about.badgeLabel}</span>
          </div>
          <div className="about-promise">
            <span className="eyebrow">OUR PROMISE</span>
            <p>“{about.promise}”</p>
            <div className="about-founder">
              <div className="about-founder-avatar">{b.founder.charAt(0)}</div>
              <div>
                <strong>{b.founder}</strong>
                <span>{b.founderTitle}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="about-copy">
          <span className="eyebrow">{about.eyebrow}</span>
          <h2>
            {about.heading}
            <br />
            <em>{about.accent}</em>
          </h2>
          <p className="about-body">{about.body}</p>
          <ul className="feature-list">
            {features.map((f) => (
              <li key={f.id}>
                <div className="feature-icon">
                  <Icon name={f.icon} size={18} />
                </div>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- ROUTES --------------------------------- */

export function RoutesSection() {
  const { content } = useContent();
  const { routes, fleet, business: b } = content;
  const sedan = fleet.find((v) => v.category === 'Sedan' && v.outstationKm);
  const suv = fleet.find((v) => /crysta/i.test(v.name) && v.outstationKm) ?? fleet.find((v) => v.category === 'SUV' && v.outstationKm);
  if (!routes.length) return null;
  const est = (v: Vehicle | undefined, r: RouteInfo) => (v ? estimateRoundTrip(v, r.distanceKm) : null);
  return (
    <section className="section section--dark routes" id="routes">
      <div className="container">
        <SectionHead
          tone="dark"
          eyebrow="OUTSTATION FROM MUMBAI"
          title="Popular"
          accent="routes."
          text={`Round-trip estimates from our published per-km rates — minimum ${MIN_KM_PER_DAY} km per day plus driver allowance. Tolls, parking and permits extra.`}
        />
        <div className="route-grid">
          {routes.map((r) => {
            const s = est(sedan, r);
            const x = est(suv, r);
            return (
              <article className="route-card" key={r.id}>
                <div className="route-top">
                  <span className="route-from">MUMBAI →</span>
                  <span className="route-note">{r.note}</span>
                </div>
                <h3>{r.destination}</h3>
                <div className="route-meta">
                  <span>
                    <RouteIcon size={14} /> {r.distanceKm} km
                  </span>
                  <span>
                    <Clock3 size={14} /> {r.duration}
                  </span>
                </div>
                <div className="route-prices">
                  {sedan && s && (
                    <div>
                      <small>Sedan · {s.days} day{s.days > 1 ? 's' : ''}</small>
                      <strong>{inr(s.total)}</strong>
                    </div>
                  )}
                  {suv && x && (
                    <div>
                      <small>
                        {suv.name.replace(/^Toyota\s+/, '')} · {x.days} day{x.days > 1 ? 's' : ''}
                      </small>
                      <strong>{inr(x.total)}</strong>
                    </div>
                  )}
                </div>
                <a className="route-link" href={waLink(b.whatsapp, `Hello ${b.name}, please quote a round trip Mumbai → ${r.destination}.`)} target="_blank" rel="noreferrer">
                  Get exact quote <ArrowUpRight size={15} />
                </a>
              </article>
            );
          })}
        </div>
        <p className="route-footnote">* Indicative round-trip estimates assuming {MIN_KM_PER_DAY} km/day minimum billing. One-way drops and multi-city itineraries are quoted separately.</p>
      </div>
    </section>
  );
}

/* --------------------------------- LOCATION -------------------------------- */

export function LocationSection() {
  const { business: b } = useContent().content;
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(b.mapQuery || b.address)}&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.mapQuery || b.address)}`;
  return (
    <section className="section section--cream location" id="location">
      <div className="container">
        <SectionHead eyebrow="FIND US" title="Our" accent="location." text={`Based in ${b.locality}, serving every corner of the Mumbai Metropolitan Region and all outstation routes from the city.`} />
        <div className="location-layout">
          <div className="map-frame">
            <iframe title={`${b.name} location map`} src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
          <div className="location-card">
            <div className="loc-row">
              <div className="loc-icon">
                <MapPin size={18} />
              </div>
              <div>
                <span>OFFICE</span>
                <p>{b.address}</p>
              </div>
            </div>
            <div className="loc-row">
              <div className="loc-icon">
                <Clock3 size={18} />
              </div>
              <div>
                <span>HOURS</span>
                <p>{b.hours}</p>
              </div>
            </div>
            <div className="loc-row">
              <div className="loc-icon">
                <Phone size={18} />
              </div>
              <div>
                <span>CALL / WHATSAPP</span>
                <p>
                  <a href={telLink(b.phonePrimary)}>{fmtPhone(b.phonePrimary)}</a>
                  {b.phoneSecondary && (
                    <>
                      <br />
                      <a href={telLink(b.phoneSecondary)}>{fmtPhone(b.phoneSecondary)}</a>
                    </>
                  )}
                </p>
              </div>
            </div>
            {b.email && (
              <div className="loc-row">
                <div className="loc-icon">
                  <Mail size={18} />
                </div>
                <div>
                  <span>EMAIL</span>
                  <p>
                    <a href={`mailto:${b.email}`}>{b.email}</a>
                  </p>
                </div>
              </div>
            )}
            <div className="loc-areas">
              <span>SERVICE AREAS</span>
              <div className="tag-row tag-row--light">
                {b.serviceAreas.map((a) => (
                  <span key={a}>{a}</span>
                ))}
              </div>
            </div>
            <a className="btn btn-dark btn-block" href={directions} target="_blank" rel="noreferrer">
              <Navigation size={16} /> GET DIRECTIONS
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------- FAQ ----------------------------------- */

export function FaqSection() {
  const { content } = useContent();
  const { faqs, policies } = content;
  const [open, setOpen] = useState<string | null>(faqs[0]?.id ?? null);
  const [openPolicy, setOpenPolicy] = useState<string | null>(null);
  return (
    <section className="section section--white faq" id="faq">
      <div className="container faq-layout">
        <div className="faq-intro">
          <span className="eyebrow">GOOD TO KNOW</span>
          <h2>
            Questions?
            <br />
            <em>Answered.</em>
          </h2>
          <p>Everything you need to know before booking a cab with us.</p>
          {policies.length > 0 && (
            <div className="policy-box" id="policies">
              <span className="eyebrow">POLICIES</span>
              {policies.map((p) => (
                <div className={`policy-item${openPolicy === p.id ? ' open' : ''}`} key={p.id}>
                  <button type="button" onClick={() => setOpenPolicy(openPolicy === p.id ? null : p.id)} aria-expanded={openPolicy === p.id}>
                    {p.title}
                    {openPolicy === p.id ? <Minus size={15} /> : <Plus size={15} />}
                  </button>
                  {openPolicy === p.id && <p>{p.body}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="faq-list">
          {faqs.map((f) => (
            <div className={`faq-item${open === f.id ? ' open' : ''}`} key={f.id}>
              <button type="button" onClick={() => setOpen(open === f.id ? null : f.id)} aria-expanded={open === f.id}>
                <span>{f.q}</span>
                {open === f.id ? <Minus size={18} /> : <Plus size={18} />}
              </button>
              {open === f.id && <p>{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- CONTACT --------------------------------- */

export function ContactSection() {
  const { business: b } = useContent().content;
  return (
    <section className="section section--yellow contact" id="contact">
      <CarGlyph className="contact-watermark" ink="#000" light="#fff" bg="#f3c01a" />
      <div className="container contact-layout">
        <div>
          <span className="eyebrow eyebrow--ink">READY WHEN YOU ARE</span>
          <h2>
            Let's get
            <br />
            <em>going.</em>
          </h2>
          <p>A quick call or message is all it takes. We are available round the clock for bookings, changes and on-trip help.</p>
        </div>
        <div className="contact-actions">
          <a href={waLink(b.whatsapp, `Hello ${b.name}, I would like to book a cab.`)} target="_blank" rel="noreferrer" className="btn btn-dark">
            <WhatsAppIcon size={19} className="wa-green" /> CHAT ON WHATSAPP
          </a>
          <a href={telLink(b.phonePrimary)} className="contact-phone">
            <span>GIVE US A CALL</span>
            <strong>{fmtPhone(b.phonePrimary)}</strong>
          </a>
          {b.phoneSecondary && (
            <a href={telLink(b.phoneSecondary)} className="contact-secondary">
              or {fmtPhone(b.phoneSecondary)} <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- FOOTER --------------------------------- */

export function Footer() {
  const { content } = useContent();
  const { business: b, services, policies } = content;
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <a href="#home" aria-label={`${b.name} home`} className="footer-logo">
            <BrandMark size={118} compact={false} className="footer-mark" />
          </a>
          <p>{b.tagline} Premium cab service across Mumbai, Navi Mumbai and Thane — airport, local, outstation, corporate and wedding travel.</p>
          <div className="socials">
            <a href={waLink(b.whatsapp, `Hello ${b.name}!`)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="social-wa">
              <WhatsAppIcon size={19} />
            </a>
            <a href={telLink(b.phonePrimary)} aria-label="Call">
              <Phone size={17} />
            </a>
            {b.instagram && (
              <a href={b.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                <AtSign size={17} />
              </a>
            )}
            {b.facebook && (
              <a href={b.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                <Globe size={17} />
              </a>
            )}
          </div>
        </div>
        <div className="footer-col">
          <span>QUICK LINKS</span>
          <a href="#home">Home</a>
          <a href="#fleet">Our Fleet</a>
          <a href="#rates">Rate Card</a>
          <a href="#routes">Outstation Routes</a>
          <a href="#about">About Us</a>
          <a href="#faq">FAQ</a>
        </div>
        <div className="footer-col">
          <span>OUR SERVICES</span>
          {services.map((s) => (
            <a key={s.id} href="#services">
              {s.title}
            </a>
          ))}
        </div>
        <div className="footer-col footer-contact">
          <span>CONTACT INFO</span>
          <a href={telLink(b.phonePrimary)}>
            <Phone size={14} /> {fmtPhone(b.phonePrimary)}
          </a>
          {b.phoneSecondary && (
            <a href={telLink(b.phoneSecondary)}>
              <Phone size={14} /> {fmtPhone(b.phoneSecondary)}
            </a>
          )}
          {b.email && (
            <a href={`mailto:${b.email}`}>
              <Mail size={14} /> {b.email}
            </a>
          )}
          <p>
            <MapPin size={14} /> {b.address}
          </p>
          <p>
            <Clock3 size={14} /> {b.hours}
          </p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} {b.name}. All rights reserved. · Founded by {b.founder}
        </span>
        <div className="footer-legal">
          {policies.map((p) => (
            <a key={p.id} href="#policies">
              {p.title}
            </a>
          ))}
          <a href="#/admin" className="footer-admin">
            Admin
          </a>
        </div>
      </div>
    </footer>
  );
}
