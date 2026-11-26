import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Phone, Send, Sparkles, X } from 'lucide-react';
import { fmtPhone, inr, telLink, waLink } from '../content/format';
import { useContent } from '../content/store';
import { VEHICLE_CATEGORIES, type SiteContent, type Vehicle } from '../content/types';
import { estimateRoundTrip } from './Sections';
import { WhatsAppIcon } from './ui';

type Msg = { id: number; from: 'bot' | 'user'; text: string };

const BRANDS = new Set(['toyota', 'maruti', 'suzuki', 'hyundai', 'mahindra', 'force', 'seater']);

export function buildReply(input: string, c: SiteContent): string {
  const q = input.toLowerCase().trim();
  const b = c.business;
  const phones = `${fmtPhone(b.phonePrimary)}${b.phoneSecondary ? ` or ${fmtPhone(b.phoneSecondary)}` : ''}`;
  const rated = c.fleet.filter((v) => v.cityPackage);
  const cheapest = rated.length ? rated.reduce((a, v) => ((v.cityPackage ?? 0) < (a.cityPackage ?? 0) ? v : a)) : null;

  const describe = (v: Vehicle) =>
    v.cityPackage
      ? `${v.name} (${v.category}, ${v.seats} seats): ${inr(v.cityPackage)} for the 8 hr / 80 km local package — extra hour ₹${v.extraHour}, extra km ₹${v.extraKm}. Outstation: ₹${v.outstationKm}/km + ₹${v.driverAllowance} driver allowance per day.`
      : `${v.name} (${v.category}, ${v.seats} seats) is priced on request — call ${phones} and we will share the best rate for your dates.`;

  if (/^(hi|hello|hey|namaste|salaam|good (morning|evening|afternoon))\b/.test(q)) {
    return `Hello! I can help with fares, vehicle options, airport transfers, outstation routes and bookings. What would you like to know?`;
  }

  const matches = c.fleet.filter((v) =>
    v.name
      .toLowerCase()
      .replace(/[()×/]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !BRANDS.has(w))
      .some((w) => q.includes(w)),
  );
  if (matches.length === 1) return describe(matches[0]);
  if (matches.length > 1 && matches.length <= 4) return matches.map(describe).join('\n\n');

  const cat =
    VEHICLE_CATEGORIES.find((k) => q.includes(k.toLowerCase())) ??
    (/\b(mpv|7 seater|seven seater|six seater|6 seater)\b/.test(q) ? 'SUV' : /\b(tempo|traveller|bus|van|17 seater|12 seater|group)\b/.test(q) ? 'Tempo Traveller' : null);
  if (cat) {
    const list = c.fleet.filter((v) => v.category === cat);
    if (list.length) return `${cat} options: ${list.map((v) => `${v.name} (${v.cityPackage ? `${inr(v.cityPackage)} / 8 hr 80 km` : 'on request'})`).join(', ')}. Ask about any vehicle by name for full details.`;
  }

  const route = c.routes.find((r) => q.includes(r.destination.toLowerCase()));
  if (route) {
    const sedan = c.fleet.find((v) => v.category === 'Sedan' && v.outstationKm);
    const suv = c.fleet.find((v) => /crysta/i.test(v.name) && v.outstationKm) ?? c.fleet.find((v) => v.category === 'SUV' && v.outstationKm);
    const parts: string[] = [];
    for (const v of [sedan, suv]) {
      if (!v) continue;
      const e = estimateRoundTrip(v, route.distanceKm);
      if (e) parts.push(`${v.name} ≈ ${inr(e.total)} (${e.days} day${e.days > 1 ? 's' : ''}, ${e.billable} km billed)`);
    }
    return `Mumbai → ${route.destination} is about ${route.distanceKm} km (${route.duration}). Indicative round-trip estimates: ${parts.join('; ')}. Tolls, parking and permits are extra. Message us on WhatsApp for an exact quote.`;
  }

  if (/airport|flight|terminal|\bt1\b|\bt2\b/.test(q)) {
    return `Yes — airport pickups and drops (T1, T2 and Navi Mumbai Airport) run 24/7 with flight tracking and luggage help. ${cheapest ? `Sedans start at ${inr(cheapest.cityPackage ?? 0)} for the 8 hr / 80 km package; ` : ''}short one-way transfers are quoted separately. Share your pickup point and flight time on WhatsApp for an exact fare.`;
  }
  if (/rate|price|fare|cost|charge|how much|package|rent|tariff/.test(q)) {
    const top = rated.slice(0, 5).map((v) => `${v.name} ${inr(v.cityPackage ?? 0)}`).join(' · ');
    return `Local 8 hr / 80 km packages: ${top}. Outstation is billed per km (min 300 km/day) plus ₹500 driver allowance. The full rate card is on this page — or ask me about a specific vehicle.`;
  }
  if (/outstation|one way|round trip|out of town|trip to|holiday|tour/.test(q)) {
    return `We run round trips and one-way drops across Maharashtra, Gujarat and Goa. Outstation fares: ${c.fleet
      .filter((v) => v.outstationKm)
      .slice(0, 4)
      .map((v) => `${v.name} ₹${v.outstationKm}/km`)
      .join(', ')} — minimum 300 km per day + ₹500 driver allowance. Tell me a destination (e.g. "Mumbai to Pune") for an estimate.`;
  }
  if (/where|address|location|located|office|reach you|directions|malad/.test(q)) {
    return `We are at ${b.address}. Hours: ${b.hours}. Tap "Get directions" in the location section for Google Maps navigation.`;
  }
  if (/wedding|marriage|shaadi|baraat|bridal|event/.test(q)) {
    const s = c.services.find((x) => /wedding/i.test(x.title));
    return s ? `${s.description} Book early for peak dates — share the date and number of guests on WhatsApp.` : `Yes, we provide decorated cars and group vehicles for weddings and events.`;
  }
  if (/darshan|sightsee|gateway|marine drive|tourist/.test(q)) {
    const s = c.services.find((x) => /darshan|sightseeing/i.test(x.title));
    return s ? `${s.description} Mumbai Darshan is quoted separately — message us with your group size.` : `Yes, full-day Mumbai sightseeing packages are available.`;
  }
  if (/corporate|company|monthly|employee|office cab/.test(q)) {
    const s = c.services.find((x) => /corporate/i.test(x.title));
    return s ? `${s.description} Call ${phones} to set up a corporate account.` : `Yes, we offer corporate travel with monthly billing.`;
  }
  if (/area|serve|cover|navi mumbai|thane|panvel|kalyan|dombivli|vasai|virar|bhiwandi/.test(q)) {
    return `We serve ${b.serviceAreas.join(', ')} — and every outstation route from Mumbai.`;
  }
  if (/toll|parking|permit|includ|inclusion|extra/.test(q)) {
    return c.rateNotes.slice(0, 3).join(' ');
  }
  if (/cancel|refund/.test(q)) {
    const p = c.policies.find((x) => /cancel/i.test(x.title));
    return p ? p.body : `Please call ${phones} to cancel or reschedule a booking.`;
  }
  if (/\bpay|upi|cash|advance|card\b/.test(q)) {
    const f = c.faqs.find((x) => /pay/i.test(x.q));
    return f ? f.a : `We accept cash, UPI and bank transfer.`;
  }
  if (/driver|chauffeur|safe|clean|sanit/.test(q)) {
    return c.features
      .slice(0, 3)
      .map((f) => f.text)
      .join(' ');
  }
  if (/hour|timing|open|24|night|late/.test(q)) {
    return `We operate ${b.hours}. Late-night and early-morning airport runs are no problem.`;
  }
  if (/book|reserve|whatsapp|call|phone|contact|number|talk|speak/.test(q)) {
    return `Booking is easy: call ${phones}, tap the WhatsApp button, or use the booking form at the top of the page. We confirm the fare and driver details before your trip.`;
  }
  return `I can help with fares, vehicles, airport transfers, outstation routes and bookings. Try "Innova Crysta rate", "Mumbai to Lonavala" or "where are you located". For anything else, our team is on WhatsApp 24/7.`;
}

/** Bottom-right quick contact: WhatsApp (green) + Call (yellow). */
export function FloatingContact() {
  const { business: b } = useContent().content;
  return (
    <div className="floating" aria-label="Quick contact">
      <a className="float-btn float-wa" href={waLink(b.whatsapp, `Hello ${b.name}, I would like to enquire about a ride.`)} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
        <WhatsAppIcon size={30} />
        <span className="float-label">WhatsApp us</span>
      </a>
      <a className="float-btn float-call" href={telLink(b.phonePrimary)} aria-label={`Call ${fmtPhone(b.phonePrimary)}`}>
        <Phone size={24} />
        <span className="float-label">Call {fmtPhone(b.phonePrimary)}</span>
      </a>
    </div>
  );
}

/** Top-right floating AI assistant pill + chat panel. */
export function AiAssistant() {
  const { content } = useContent();
  const { business: b, chatbot } = content;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(() => [{ id: 1, from: 'bot', text: chatbot.greeting }]);
  const listRef = useRef<HTMLDivElement>(null);
  const counter = useRef(2);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  function send(text = input) {
    const t = text.trim();
    if (!t || typing) return;
    setMessages((m) => [...m, { id: counter.current++, from: 'user', text: t }]);
    setInput('');
    setTyping(true);
    const reply = buildReply(t, content);
    window.setTimeout(() => {
      setMessages((m) => [...m, { id: counter.current++, from: 'bot', text: reply }]);
      setTyping(false);
    }, 450 + Math.min(900, reply.length * 4));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send();
  }

  return (
    <>
      <button className={`ai-launcher${open ? ' is-open' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="zen-ai-panel" aria-label={open ? 'Close assistant' : `Open ${chatbot.name}`}>
        <span className="ai-launcher-icon">{open ? <X size={16} /> : <Sparkles size={16} />}</span>
        <span className="ai-launcher-text">
          {open ? (
            'Close'
          ) : (
            <>
              <span className="ai-long">Ask Zen AI</span>
              <span className="ai-short">Ask AI</span>
            </>
          )}
        </span>
      </button>
      {open && (
        <div className="chat" id="zen-ai-panel" role="dialog" aria-label={`${chatbot.name} chat`}>
          <div className="chat-head">
            <div className="chat-avatar">
              <Sparkles size={18} />
            </div>
            <div>
              <strong>{chatbot.name}</strong>
              <span>
                <i /> Online · answers from our live rate card
              </span>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat">
              <X size={19} />
            </button>
          </div>
          <div className="chat-messages" ref={listRef}>
            {messages.map((m) => (
              <div key={m.id} className={`bubble bubble--${m.from}`}>
                {m.text}
              </div>
            ))}
            {typing && (
              <div className="bubble bubble--bot bubble--typing">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>
          {chatbot.suggestions.length > 0 && (
            <div className="chat-suggest">
              {chatbot.suggestions.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <form className="chat-form" onSubmit={onSubmit}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about fares, routes, booking…" aria-label="Message" />
            <button type="submit" aria-label="Send">
              <Send size={16} />
            </button>
          </form>
          <a className="chat-foot" href={waLink(b.whatsapp, `Hello ${b.name}, I have a question.`)} target="_blank" rel="noreferrer">
            Need a human? Chat with our team on WhatsApp →
          </a>
        </div>
      )}
    </>
  );
}
