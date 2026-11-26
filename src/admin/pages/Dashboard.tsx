import { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  getDashboardStats,
  getBookingTrend,
  getCarTypeBreakdown,
  getSourceBreakdown,
  getStatusBreakdown,
} from '@/lib/bookings';
import type { BreakdownPoint, DailyPoint, PeriodStat } from '@/lib/bookings';

const COLORS = ['#FFC400', '#111111', '#E8AE00', '#5B5B5B', '#FFE28A', '#8C8F8A'];

function money(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

function StatCard({ label, count, revenue }: { label: string; count: number; revenue: number }) {
  return (
    <div className="zc-stat-card">
      <div className="zc-stat-label">{label}</div>
      <div className="zc-stat-value">{count}</div>
      <div className="zc-stat-revenue">{money(revenue)}</div>
    </div>
  );
}

export function Dashboard() {
  const [stats, setStats] = useState<{ today: PeriodStat; week: PeriodStat; month: PeriodStat; total: PeriodStat } | null>(null);
  const [trend, setTrend] = useState<DailyPoint[]>([]);
  const [trendDays, setTrendDays] = useState<7 | 30>(30);
  const [carType, setCarType] = useState<BreakdownPoint[]>([]);
  const [source, setSource] = useState<BreakdownPoint[]>([]);
  const [status, setStatus] = useState<BreakdownPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([getDashboardStats(), getCarTypeBreakdown(), getSourceBreakdown(), getStatusBreakdown()])
      .then(([s, ct, src, st]) => {
        if (cancelled) return;
        setStats(s);
        setCarType(ct);
        setSource(src);
        setStatus(st);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load dashboard.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    getBookingTrend(trendDays).then(setTrend).catch(() => {});
  }, [trendDays]);

  if (error) return <div className="zc-admin-error">{error}</div>;
  if (loading || !stats) return <div className="zc-admin-loading">Loading dashboard…</div>;

  return (
    <div className="zc-dash">
      <div className="zc-stat-grid">
        <StatCard label="Today's Bookings" count={stats.today.count} revenue={stats.today.revenue} />
        <StatCard label="This Week" count={stats.week.count} revenue={stats.week.revenue} />
        <StatCard label="This Month" count={stats.month.count} revenue={stats.month.revenue} />
        <StatCard label="All Time Total" count={stats.total.count} revenue={stats.total.revenue} />
      </div>

      <div className="zc-dash-split">
        <div className="zc-panel">
          <div className="zc-panel-head">
            <h3>Booking & Revenue Trend</h3>
            <div className="zc-trend-toggle">
              <button className={trendDays === 7 ? 'active' : ''} onClick={() => setTrendDays(7)}>
                7 days
              </button>
              <button className={trendDays === 30 ? 'active' : ''} onClick={() => setTrendDays(30)}>
                30 days
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFC400" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#FFC400" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number, n: string) => (n === 'revenue' ? money(v) : v)} />
              <Area type="monotone" dataKey="bookings" stroke="#111" fill="url(#rev)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="zc-panel">
          <h3>Booking Status</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={status} dataKey="count" nameKey="label" innerRadius={55} outerRadius={85} paddingAngle={2}>
                {status.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="zc-legend">
            {status.map((s, i) => (
              <div key={s.label}>
                <span style={{ background: COLORS[i % COLORS.length] }} /> {s.label} ({s.count})
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="zc-dash-split">
        <div className="zc-panel">
          <h3>Car Type Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={carType} dataKey="count" nameKey="label" outerRadius={85}>
                {carType.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="zc-legend">
            {carType.map((c, i) => (
              <div key={c.label}>
                <span style={{ background: COLORS[i % COLORS.length] }} /> {c.label} ({c.count})
              </div>
            ))}
          </div>
        </div>

        <div className="zc-panel">
          <h3>Booking Source</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={source} dataKey="count" nameKey="label" outerRadius={85}>
                {source.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="zc-legend">
            {source.map((s, i) => (
              <div key={s.label}>
                <span style={{ background: COLORS[i % COLORS.length] }} /> {s.label} ({s.count})
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
