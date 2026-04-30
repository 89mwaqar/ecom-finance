import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, TableSkeleton, Badge } from '../components/UI';
import { Plus, Pencil, Trash2, Upload, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n || 0).toLocaleString();

export default function Courier() {
  const [tab, setTab] = useState('couriers');
  const [couriers, setCouriers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [returns, setReturns] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [returnModal, setReturnModal] = useState(false);
  const [claimModal, setClaimModal] = useState(false);
  const [csvModal, setCsvModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedCourierId, setSelectedCourierId] = useState('');
  const [confirmedRows, setConfirmedRows] = useState([]);
  const [form, setForm] = useState({ name: '', forward_charge: '', return_charge: '', avg_delivery_days: 3, remittance_schedule: 'weekly' });
  const [returnForm, setReturnForm] = useState({ condition: 'good', notes: '' });
  const [claimForm, setClaimForm] = useState({ status: 'closed', received_amount: '', notes: '' });

  useEffect(() => { loadAll(); }, [tab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      if (tab === 'couriers') { const r = await api.get('/couriers'); setCouriers(r.data.data); }
      if (tab === 'bookings') { const r = await api.get('/courier-bookings?limit=50'); setBookings(r.data.data); }
      if (tab === 'returns') { const r = await api.get('/courier-bookings/returns'); setReturns(r.data.data); }
      if (tab === 'claims') { const r = await api.get('/courier-bookings/claims'); setClaims(r.data.data); }
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  };

  const openAdd = () => { setEditing(null); setForm({ name: '', forward_charge: '', return_charge: '', avg_delivery_days: 3, remittance_schedule: 'weekly' }); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ name: c.name, forward_charge: c.forward_charge, return_charge: c.return_charge, avg_delivery_days: c.avg_delivery_days, remittance_schedule: c.remittance_schedule }); setModal(true); };

  const saveCourier = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (editing) await api.put(`/couriers/${editing.id}`, form);
      else await api.post('/couriers', form);
      toast.success('Saved'); setModal(false); loadAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const delCourier = async (id) => {
    if (!window.confirm('Delete?')) return;
    try { await api.delete(`/couriers/${id}`); toast.success('Deleted'); loadAll(); }
    catch { toast.error('Failed'); }
  };

  const handleCsvFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post('/courier-bookings/preview-csv', fd);
      setPreview(res.data);
      setConfirmedRows(res.data.data.map(r => ({ ...r, skip: !r.matched_order })));
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const doImport = async () => {
    if (!selectedCourierId) { toast.error('Select courier first'); return; }
    if (submitting) return;
    setSubmitting(true);
    try {
      const rows = confirmedRows.filter(r => !r.skip).map(r => ({ tracking_number: r.tracking_number, order_id: r.matched_order?.id, status: r.status || 'dispatched' }));
      const res = await api.post('/courier-bookings/import-csv', { courier_id: selectedCourierId, confirmed_rows: rows });
      toast.success(`Imported ${res.data.data.imported} bookings`);
      setCsvModal(false); setPreview(null); loadAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const openReturnConfirm = (r) => { setSelectedReturn(r); setReturnForm({ condition: 'good', notes: '' }); setReturnModal(true); };

  const confirmReturn = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.post('/courier-bookings/returns/confirm', { courier_booking_id: selectedReturn.courier_bookings?.id, order_id: selectedReturn.id, ...returnForm });
      toast.success('Return confirmed'); setReturnModal(false); loadAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const openClaimUpdate = (c) => { setSelectedClaim(c); setClaimForm({ status: 'closed', received_amount: '', notes: '' }); setClaimModal(true); };

  const updateClaim = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.put(`/courier-bookings/claims/${selectedClaim.id}`, claimForm);
      toast.success('Claim updated'); setClaimModal(false); loadAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  return (
    <div>
      <PageHeader title="Courier Management">
        {tab === 'couriers' && <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Courier</button>}
        {tab === 'bookings' && <button className="btn btn-primary" onClick={() => setCsvModal(true)}><Upload size={16} /> Upload CSV</button>}
      </PageHeader>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['couriers', 'bookings', 'returns', 'claims'].map(t => (
          <button key={t} className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
        ))}
      </div>

      {/* Couriers Tab */}
      {tab === 'couriers' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Forward Charge</th><th>Return Charge</th><th>Avg Days</th><th>Remittance</th><th>Actions</th></tr></thead>
              {loading ? <TableSkeleton rows={3} cols={6} /> : (
                <tbody>
                  {couriers.length === 0 ? <tr><td colSpan={6}><EmptyState message="No couriers added" action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add</button>} /></td></tr> :
                    couriers.map(c => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 500 }}>{c.name}</td>
                        <td>₨{fmt(c.forward_charge)}</td>
                        <td>₨{fmt(c.return_charge)}</td>
                        <td>{c.avg_delivery_days} days</td>
                        <td>{c.remittance_schedule}</td>
                        <td><div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary" onClick={() => openEdit(c)}><Pencil size={13} /></button>
                          <button className="btn btn-danger" onClick={() => delCourier(c.id)}><Trash2 size={13} /></button>
                        </div></td>
                      </tr>
                    ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Bookings Tab */}
      {tab === 'bookings' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Tracking</th><th>Order</th><th>Customer</th><th>Courier</th><th>COD</th><th>Status</th></tr></thead>
              {loading ? <TableSkeleton rows={5} cols={6} /> : (
                <tbody>
                  {bookings.length === 0 ? <tr><td colSpan={6}><EmptyState message="No bookings" /></td></tr> :
                    bookings.map(b => (
                      <tr key={b.id}>
                        <td><code style={{ fontSize: 12 }}>{b.tracking_number}</code></td>
                        <td>{b.orders?.shopify_order_id}</td>
                        <td>{b.orders?.customer_name}</td>
                        <td>{b.couriers?.name}</td>
                        <td>₨{fmt(b.cod_amount)}</td>
                        <td><Badge status={b.status} /></td>
                      </tr>
                    ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Returns Tab */}
      {tab === 'returns' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
              {loading ? <TableSkeleton rows={5} cols={5} /> : (
                <tbody>
                  {returns.length === 0 ? <tr><td colSpan={5}><EmptyState message="No returns" /></td></tr> :
                    returns.map(r => (
                      <tr key={r.id}>
                        <td>{r.shopify_order_id}</td>
                        <td>{r.customer_name}</td>
                        <td>₨{fmt(r.net_amount)}</td>
                        <td><Badge status={r.status} /></td>
                        <td>{r.status === 'return_incoming' && <button className="btn btn-primary" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => openReturnConfirm(r)}><CheckCircle size={13} /> Confirm</button>}</td>
                      </tr>
                    ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Claims Tab */}
      {tab === 'claims' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Courier</th><th>Claim Amount</th><th>Received</th><th>Status</th><th>Condition</th><th>Action</th></tr></thead>
              {loading ? <TableSkeleton rows={5} cols={6} /> : (
                <tbody>
                  {claims.length === 0 ? <tr><td colSpan={6}><EmptyState message="No claims" /></td></tr> :
                    claims.map(c => (
                      <tr key={c.id}>
                        <td>{c.couriers?.name}</td>
                        <td>₨{fmt(c.claim_amount)}</td>
                        <td>₨{fmt(c.received_amount)}</td>
                        <td><Badge status={c.status} /></td>
                        <td><Badge status={c.returns?.condition} /></td>
                        <td>{c.status === 'open' && <button className="btn btn-primary" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => openClaimUpdate(c)}>Update</button>}</td>
                      </tr>
                    ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Courier Modal */}
      {modal && (
        <Modal title={editing ? 'Edit Courier' : 'Add Courier'} onClose={() => setModal(false)}>
          <form onSubmit={saveCourier}>
            <FormRow label="Courier Name"><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Leopards" /></FormRow>
            <FormRow label="Forward Charge (₨)"><input type="number" className="input" value={form.forward_charge} onChange={e => setForm({ ...form, forward_charge: e.target.value })} /></FormRow>
            <FormRow label="Return Charge (₨)"><input type="number" className="input" value={form.return_charge} onChange={e => setForm({ ...form, return_charge: e.target.value })} /></FormRow>
            <FormRow label="Avg Delivery Days"><input type="number" className="input" value={form.avg_delivery_days} onChange={e => setForm({ ...form, avg_delivery_days: e.target.value })} /></FormRow>
            <FormRow label="Remittance Schedule">
              <select className="input" value={form.remittance_schedule} onChange={e => setForm({ ...form, remittance_schedule: e.target.value })}>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* CSV Upload Modal */}
      {csvModal && (
        <Modal title="Upload Courier CSV" onClose={() => { setCsvModal(false); setPreview(null); }}>
          <FormRow label="Courier">
            <select className="input" value={selectedCourierId} onChange={e => setSelectedCourierId(e.target.value)} required>
              <option value="">Select courier...</option>
              {couriers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FormRow>
          <FormRow label="Tracking CSV"><input type="file" accept=".csv" onChange={handleCsvFile} disabled={uploading} /></FormRow>
          {uploading && <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Parsing...</p>}
          {preview && (
            <div>
              <p style={{ fontSize: 13, marginBottom: 8 }}>Found {preview.data.length} rows — {preview.unmatched} unmatched</p>
              <div style={{ maxHeight: 250, overflowY: 'auto', fontSize: 13 }}>
                {confirmedRows.map((row, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="checkbox" checked={!row.skip} onChange={e => { const r = [...confirmedRows]; r[i].skip = !e.target.checked; setConfirmedRows(r); }} />
                    <code style={{ fontSize: 11 }}>{row.tracking_number}</code>
                    <span style={{ flex: 1, fontSize: 12, color: row.matched_order ? 'var(--success)' : 'var(--danger)' }}>
                      {row.matched_order ? `✓ ${row.matched_order.customer_name}` : '✗ No match'}
                    </span>
                    <span className={`badge ${row.status === 'delivered' ? 'badge-green' : row.status === 'returned' ? 'badge-red' : 'badge-yellow'}`} style={{ fontSize: 11 }}>{row.status}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
                <button className="btn btn-secondary" onClick={() => setPreview(null)}>Back</button>
                <button className="btn btn-primary" onClick={doImport} disabled={submitting}>{submitting ? 'Importing...' : `Import ${confirmedRows.filter(r => !r.skip).length}`}</button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Return Confirm Modal */}
      {returnModal && selectedReturn && (
        <Modal title="Confirm Return" onClose={() => setReturnModal(false)}>
          <p style={{ fontSize: 14, marginBottom: 16 }}>Order: <b>{selectedReturn.shopify_order_id}</b> — ₨{fmt(selectedReturn.net_amount)}</p>
          <form onSubmit={confirmReturn}>
            <FormRow label="Condition of Received Item">
              <select className="input" value={returnForm.condition} onChange={e => setReturnForm({ ...returnForm, condition: e.target.value })}>
                <option value="good">Good — Add back to inventory</option>
                <option value="damaged">Damaged — Open courier claim</option>
                <option value="wrong_item">Wrong Item — Open courier claim</option>
              </select>
            </FormRow>
            <FormRow label="Notes"><input className="input" value={returnForm.notes} onChange={e => setReturnForm({ ...returnForm, notes: e.target.value })} /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setReturnModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Confirm Return'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Claim Update Modal */}
      {claimModal && selectedClaim && (
        <Modal title="Update Claim" onClose={() => setClaimModal(false)}>
          <p style={{ fontSize: 14, marginBottom: 4 }}>Courier: <b>{selectedClaim.couriers?.name}</b></p>
          <p style={{ fontSize: 14, marginBottom: 16 }}>Claim Amount: <b>₨{fmt(selectedClaim.claim_amount)}</b></p>
          <form onSubmit={updateClaim}>
            <FormRow label="Resolution">
              <select className="input" value={claimForm.status} onChange={e => setClaimForm({ ...claimForm, status: e.target.value })}>
                <option value="closed">Closed — Courier paid compensation</option>
                <option value="closed">Closed — No compensation (write off as loss)</option>
              </select>
            </FormRow>
            <FormRow label="Amount Received (₨ — enter 0 if nothing)"><input type="number" className="input" value={claimForm.received_amount} onChange={e => setClaimForm({ ...claimForm, received_amount: e.target.value })} required /></FormRow>
            <FormRow label="Notes"><input className="input" value={claimForm.notes} onChange={e => setClaimForm({ ...claimForm, notes: e.target.value })} /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setClaimModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Close Claim'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
