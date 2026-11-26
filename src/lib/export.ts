import type { Booking } from '@/admin/types';
import { STATUS_LABELS, SOURCE_LABELS, PAYMENT_STATUS_LABELS } from '@/admin/types';

function toRows(bookings: Booking[]) {
  return bookings.map((b) => ({
    'Booking ID': b.booking_id,
    Customer: b.customer_name,
    Phone: b.customer_phone,
    Date: b.booking_date,
    Time: b.booking_time ?? '',
    Pickup: b.pickup_location,
    Drop: b.drop_location,
    'Car Type': b.car_type,
    Vehicle: b.vehicle_name ?? '',
    Price: b.price,
    Status: STATUS_LABELS[b.booking_status],
    Source: SOURCE_LABELS[b.booking_source],
    Payment: PAYMENT_STATUS_LABELS[b.payment_status],
    'Created At': b.created_at,
  }));
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(value: unknown) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// CSV no longer loads the large XLSX library at all.
export function downloadCSV(bookings: Booking[], filenameBase: string) {
  const rows = toRows(bookings);
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header as keyof typeof row])).join(',')),
  ].join('\r\n');
  triggerDownload(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }), `${filenameBase}.csv`);
}

// XLSX is downloaded only when the user explicitly clicks Excel export.
export async function downloadExcel(bookings: Booking[], filenameBase: string) {
  const XLSX = await import('xlsx');
  const rows = toRows(bookings);
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0] ?? {}).map(() => ({ wch: 16 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bookings');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerDownload(new Blob([buf], { type: 'application/octet-stream' }), `${filenameBase}.xlsx`);
}

// jsPDF and autotable are also loaded only when PDF export is requested.
export async function downloadPDF(
  bookings: Booking[],
  opts: { from: string; to: string; totals: { count: number; revenue: number; completed: number; cancelled: number; pending: number } }
) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('ZEN CABS', 14, 18);
  doc.setFontSize(11);
  doc.text('Booking Report', 14, 25);
  doc.setFontSize(9);
  doc.text(`Report period: ${opts.from} to ${opts.to}`, 14, 31);

  doc.setFontSize(10);
  const summaryLines = [
    `Total Bookings: ${opts.totals.count}`,
    `Total Revenue: Rs. ${opts.totals.revenue.toLocaleString('en-IN')}`,
    `Completed: ${opts.totals.completed}`,
    `Cancelled: ${opts.totals.cancelled}`,
    `Pending: ${opts.totals.pending}`,
  ];
  summaryLines.forEach((line, i) => doc.text(line, 14, 40 + i * 6));

  autoTable(doc, {
    startY: 40 + summaryLines.length * 6 + 6,
    head: [['Booking ID', 'Customer', 'Date', 'Pickup', 'Drop', 'Car', 'Price', 'Status']],
    body: bookings.map((b) => [
      b.booking_id,
      b.customer_name,
      b.booking_date,
      b.pickup_location,
      b.drop_location,
      b.car_type,
      `Rs. ${Number(b.price).toLocaleString('en-IN')}`,
      STATUS_LABELS[b.booking_status],
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [17, 17, 17], textColor: [255, 196, 0] },
  });

  doc.save(`zen-cabs-report-${opts.from}-to-${opts.to}.pdf`);
}
