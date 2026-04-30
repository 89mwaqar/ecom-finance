import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, TableSkeleton, Pagination } from '../components/UI';
import { Plus, Trash2, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n || 0).toLocaleString();
const PLATFORMS = ['Meta', 'TikTok', 'Google', 'Other'];

export default function Ads() {
  const [tab, setTab] = useState('spend');
  const [spend, setSpend] = useState([]);
  const [topups, setTopups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState([]);
  const [skus, setSkus] = useState([]);
  const [modal, setModal] = useState(false);
  const [topupModal, setTopupModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ spend_date: new Date().toISOString().split('T')[0], platform: 'Meta', spend_type: 'lumpsum', amount: '', store_id: '', sku_id: '' });
  const [topupForm, setTopupForm] = useState({ platform: 'Meta', topup_date: new Date().toISOString().split('T')[0], amount: '', date_range_start: '', date_range_end: '' });

  useEffect(() => {
    api.get('/stores').then(r => setStores(r.data.data)).catch(() => {});
    api.get('/skus?limit=100').then(r => setSkus(r.data.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      const [s, t] = await Promise.all([api.get(`/ads?${params}`), api.get('/ads/topups')]);
      setSpend(s.data.data); setTopups(t.data.data);
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  }, [dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  const saveSpend = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try { await api.post('/ads', form); toast.success('Added'); setModal(false); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const saveTopup = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try { await api.post('/ads/topups', topupForm); toast.success('Topup added'); setTopupModal(false); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const delSpend = async (id) => {
    if (!window.confirm('Delete?')) return;
    try { await api.delete(`/ads/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  const delTopup = async (id) => {
    if (!window.confirm('Delete?')) return;
    try { await api.delete(`/ads/topups/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <PageHeader title="Ads Spend">
        <button className="btn btn-secondary" onClick={() => setTopupModal(true)}><CreditCard size={16} /> Add Bank Topup</button>
        <button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Add Spend</button>
      </PageHeader>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button className={`btn ${tab === 'spend' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('spend')}>Ads Dashboard Spend</button>
        <button className={`btn ${tab === 'topups' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('topups')}>Bank Topups</button>
      </div>

      {tab === 'spend' && <>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input type="date" className="input" style={{ width: 160 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <input type="date" className="input" style={{ width: 160 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Platform</th><th>Type</th><th>SKU</th><th>Amount</th><th></th></tr></thead>
              {loading ? <TableSkeleton rows={5} cols={6} /> : (
                <tbody>
                  {spend.length === 0 ? <tr><td colSpan={6}><EmptyState message="No spend recorded" /></td></tr> :
                    spend.map(s => (
                      <tr key={s.id}>
                        <td>{s.spend_date}</td>
                        <td><span className="badge badge-blue">{s.platform}</span></td>
                        <td>{s.spend_type}</td>
                        <td>{s.skus?.name || '—'}</td>
                        <td>₨{fmt(s.amount)}</td>
                        <td><button className="btn btn-danger" style={{ padding: '4px 8px' }} onClick={() => delSpend(s.id)}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      </>}

      {tab === 'topups' && (
        <div className="card">
          <div style={{ marginBottom: 12, fontSize: 13, color: 'var(--text-muted)' }}>Bank topups are prorated daily across the date range and shown as financial ads spend.</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Topup Date</th><th>Platform</th><th>Amount</th><th>Range</th><th>Daily Rate</th><th></th></tr></thead>
              {loading ? <TableSkeleton rows={3} cols={6} /> : (
                <tbody>
                  {topups.length === 0 ? <tr><td colSpan={6}><EmptyState message="No topups recorded" /></td></tr> :
                    topups.map(t => (
                      <tr key={t.id}>
                        <td>{t.topup_date}</td>
                        <td><span className="badge badge-blue">{t.platform}</span></td>
                        <td>₨{fmt(t.amount)}</td>
                        <td style={{ fontSize: 12 }}>{t.date_range_start} → {t.date_range_end}</td>
                        <td>₨{fmt(t.daily_amount)}/day</td>
                        <td><button className="btn btn-danger" style={{ padding: '4px 8px' }} onClick={() => delTopup(t.id)}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {modal && (
        <Modal title="Add Ads Spend" onClose={() => setModal(false)}>
          <form onSubmit={saveSpend}>
            <FormRow label="Date"><input type="date" className="input" value={form.spend_date} onChange={e => setForm({ ...form, spend_date: e.target.value })} required /></FormRow>
            <FormRow label="Platform">
              <select className="input" value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
                {PLATFORMS.map(p => <option key={p}>{p}</option>)}
              </select>
            </FormRow>
            <FormRow label="Type">
              <select className="input" value={form.spend_type} onChange={e => setForm({ ...form, spend_type: e.target.value })}>
                <option value="lumpsum">Lumpsum (overall)</option>
                <option value="product">Product Specific</option>
              </select>
            </FormRow>
            {form.spend_type === 'product' && (
              <FormRow label="SKU">
                <select className="input" value={form.sku_id} onChange={e => setForm({ ...form, sku_id: e.target.value })}>
                  <option value="">Select SKU...</option>
                  {skus.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </FormRow>
            )}
            <FormRow label="Amount (₨)"><input type="number" className="input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {topupModal && (
        <Modal title="Add Bank Topup" onClose={() => setTopupModal(false)}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Record when money left your bank account for ads. System will prorate daily across the date range.</p>
          <form onSubmit={saveTopup}>
            <FormRow label="Platform">
              <select className="input" value={topupForm.platform} onChange={e => setTopupForm({ ...topupForm, platform: e.target.value })}>
                {PLATFORMS.map(p => <option key={p}>{p}</option>)}
              </select>
            </FormRow>
            <FormRow label="Date Money Left Bank"><input type="date" className="input" value={topupForm.topup_date} onChange={e => setTopupForm({ ...topupForm, topup_date: e.target.value })} required /></FormRow>
            <FormRow label="Amount (₨)"><input type="number" className="input" value={topupForm.amount} onChange={e => setTopupForm({ ...topupForm, amount: e.target.value })} required /></FormRow>
            <FormRow label="Covers From Date"><input type="date" className="input" value={topupForm.date_range_start} onChange={e => setTopupForm({ ...topupForm, date_range_start: e.target.value })} required /></FormRow>
            <FormRow label="Covers To Date"><input type="date" className="input" value={topupForm.date_range_end} onChange={e => setTopupForm({ ...topupForm, date_range_end: e.target.value })} required /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setTopupModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
