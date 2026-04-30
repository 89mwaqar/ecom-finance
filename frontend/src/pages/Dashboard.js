import { useState, useEffect } from 'react';
import api from '../api';
import { StatCard, Skeleton, Alert } from '../components/UI';
import { AlertCircle, TrendingUp, TrendingDown } from 'lucide-react';

const fmt = (n) => Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 });
const pct = (n) => `${n || 0}%`;

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const today = new Date().toISOString().split('T')[0];
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);

  useEffect(() => { load(); }, [dateFrom, dateTo]);

  const load = async () => {
    setLoading(true);
    try {
      const [dash, dailyRes] = await Promise.all([
        api.get(`/dashboard?date_from=${dateFrom}&date_to=${dateTo}`),
        api.get(`/dashboard/daily?date_from=${dateFrom}&date_to=${dateTo}`)
      ]);
      setData(dash.data.data);
      setDaily(dailyRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load');
    } finally { setLoading(false); }
  };

  const s = data?.summary;
  const p = data?.pending_actions;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>Dashboard</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="date" className="input" style={{ width: 160 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <span style={{ color: 'var(--text-muted)' }}>to</span>
          <input type="date" className="input" style={{ width: 160 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
      </div>

      {error && <div style={{ marginBottom: 16 }}><Alert type="error" message={error} /></div>}

      {/* Pending Actions */}
      {p && (p.unconfirmed_returns > 0 || p.open_claims > 0 || p.unmapped_skus > 0 || p.undispatched_orders > 0) && (
        <div style={{ background: '#fef9c3', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#92400e', fontWeight: 600, fontSize: 14 }}>
            <AlertCircle size={16} /> Pending Actions
          </div>
          {p.unconfirmed_returns > 0 && <span style={{ fontSize: 13, color: '#92400e' }}>⚠ {p.unconfirmed_returns} unconfirmed returns</span>}
          {p.open_claims > 0 && <span style={{ fontSize: 13, color: '#92400e' }}>⚠ {p.open_claims} open courier claims</span>}
          {p.unmapped_skus > 0 && <span style={{ fontSize: 13, color: '#92400e' }}>⚠ {p.unmapped_skus} unmapped SKUs</span>}
          {p.undispatched_orders > 0 && <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>🔴 {p.undispatched_orders} orders not shipped</span>}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
          {Array(12).fill(0).map((_, i) => <div key={i} className="stat-card"><Skeleton h="60px" /></div>)}
        </div>
      ) : s && (
        <>
          {/* Orders Row */}
          <div style={{ marginBottom: 8, fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Orders</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
            <StatCard label="Total Orders" value={s.total_orders} />
            <StatCard label="Cancelled" value={s.cancelled_orders} sub={`${s.total_orders > 0 ? ((s.cancelled_orders / s.total_orders) * 100).toFixed(0) : 0}% rate`} />
            <StatCard label="Dispatched" value={s.dispatched_orders} />
            <StatCard label="Delivered" value={s.delivered_orders} sub={`${s.order_delivery_ratio}% delivery ratio`} />
            <StatCard label="Returned" value={s.returned_orders} sub={`${s.return_ratio}% return ratio`} />
            {s.orders_not_shipped > 0 && <StatCard label="Not Shipped 🔴" value={s.orders_not_shipped} valueClass="profit-negative" />}
          </div>

          {/* Sales Row */}
          <div style={{ marginBottom: 8, fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Sales & Profit</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
            <StatCard label="Gross Sales" value={`₨${fmt(s.gross_sales)}`} />
            <StatCard label="After Cancellation" value={`₨${fmt(s.sales_after_cancellation)}`} />
            <StatCard label="Delivered Value" value={`₨${fmt(s.delivered_value)}`} />
            <StatCard label="Net Profit" value={`₨${fmt(s.net_profit)}`} valueClass={s.net_profit >= 0 ? 'profit-positive' : 'profit-negative'} sub={`CM: ${s.cm_percent}%`} />
            <StatCard label="ROAS" value={s.roas} sub="Return on ad spend" />
            <StatCard label="Paid by Courier" value={`₨${fmt(s.paid_by_courier)}`} />
          </div>

          {/* Costs Row */}
          <div style={{ marginBottom: 8, fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Costs</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
            <StatCard label="COGS" value={`₨${fmt(s.total_cogs)}`} sub={`${s.cogs_percent}% of sales`} />
            <StatCard label="Courier Charges" value={`₨${fmt(s.total_courier_charges)}`} />
            <StatCard label="Ads (Dashboard)" value={`₨${fmt(s.total_ads_spend)}`} />
            <StatCard label="Ads (Financial)" value={`₨${fmt(s.total_financial_ads)}`} sub={`Variance: ₨${fmt(s.ads_variance)}`} />
            <StatCard label="Expenses" value={`₨${fmt(s.total_expenses)}`} />
          </div>
        </>
      )}

      {/* Daily Breakdown Table */}
      {daily.length > 0 && (
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 15 }}>Daily Breakdown</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Orders</th>
                  <th>Cancelled</th>
                  <th>Delivered</th>
                  <th>Returned</th>
                  <th>Gross Sales</th>
                  <th>Ads Spend</th>
                  <th>ROAS</th>
                  <th>Delivery %</th>
                  <th>Return %</th>
                  <th>Net Profit</th>
                  <th>CM%</th>
                </tr>
              </thead>
              <tbody>
                {daily.map(d => (
                  <tr key={d.date}>
                    <td style={{ fontWeight: 500 }}>{d.date}</td>
                    <td>{d.orders}</td>
                    <td>{d.cancelled}</td>
                    <td>{d.delivered}</td>
                    <td>{d.returned}</td>
                    <td>₨{fmt(d.gross_sales)}</td>
                    <td>₨{fmt(d.ads_spend)}</td>
                    <td>{d.roas}</td>
                    <td>{pct(d.delivery_ratio)}</td>
                    <td>{pct(d.return_ratio)}</td>
                    <td style={{ fontWeight: 600, color: d.net_profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>₨{fmt(d.net_profit)}</td>
                    <td style={{ color: d.cm_percent >= 0 ? 'var(--success)' : 'var(--danger)' }}>{d.cm_percent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
