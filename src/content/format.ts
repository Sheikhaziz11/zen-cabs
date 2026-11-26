export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export const digits = (phone: string) => phone.replace(/\D/g, '');

/** 9892955145 → +91 98929 55145 */
export function fmtPhone(phone: string) {
  const d = digits(phone).replace(/^91(?=\d{10}$)/, '');
  if (d.length !== 10) return phone;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

export const telLink = (phone: string) => {
  const d = digits(phone);
  return `tel:+${d.startsWith('91') && d.length === 12 ? d : `91${d}`}`;
};

export const waLink = (phone: string, text: string) => {
  const d = digits(phone);
  const full = d.startsWith('91') && d.length === 12 ? d : `91${d}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const todayISO = () => new Date().toISOString().split('T')[0];
