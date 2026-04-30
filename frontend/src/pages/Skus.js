import { useState, useEffect } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, TableSkeleton, Pagination } from '../components/UI';
import { Plus, Pencil, Trash2, Link, History } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Skus() {
  const [skus, setSkus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [mappingModal, setMappingModal] = useState(false);
  const [historyModal, setHistoryModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedSku, setSelectedSku] = useState(null);
  const [history, setHistory] = useState([]);
  const [stores, setStores] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ sku_code: '', name: '', category: '', current_cost_price: '', low_stock_threshold: 5 });
  const [mapForm, setMapForm] = useState({ source: 'shopify', mapped_name: '', store_id: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { loadStores(); }, []);
  useEffect(() => { load(); }, [page, search]);

  const loadStores = async () => {
    try { const res = await api.get('/stores'); setStores(res.data.data); } catch {}
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/skus?page=${page}&limit=20${search ? `&search=${search}` : ''}`);
      setSkus(res.data.data); setTotal(res.data.pagination.total);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const openAdd = () => { setEditing(null); setForm({ sku_code: '', name: '', category: '', current_cost_price: '', low_stock_threshold: 5 }); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ sku_code: s.sku_code, name: s.name, category: s.category || '', current_cost_price: s.current_cost_price, low_stock_threshold: s.low_stock_threshold }); setModal(true); };

  const save = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (editing) await api.put(`/skus/${editing.id}`, form);
      else await api.post('/skus', form);
      toast.success('Saved'); setModal(false); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this SKU?')) return;
    try { await api.delete(`/skus/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  const openMapping = (sku) => { setSelectedSku(sku); setMapForm({ source: 'shopify', mapped_name: '', store_id: '' }); setMappingModal(true); };

  const addMapping = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try { await api.post(`/skus/${selectedSku.id}/mappings`, mapForm); toast.success('Mapping added'); load(); setMappingModal(false); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const removeMapping = async (mappingId) => {
    try { await api.delete(`/skus/mappings/${mappingId}`); toast.success('Mapping removed'); load(); }
    catch { toast.error('Failed'); }
  };

  const openHistory = async (sku) => {
    setSelectedSku(sku);
    try { const res = await api.get(`/skus/${sku.id}/cost-history`); setHistory(res.data.data); setHistoryModal(true); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <PageHeader title="Item Master (SKUs)">
        <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add SKU</button>
      </PageHeader>

      <div style={{ marginBottom: 16 }}>
        <input className="input" style={{ maxWidth: 300 }} placeholder="Search SKUs..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>SKU Code</th><th>Name</th><th>Category</th><th>Cost Price</th><th>Stock</th><th>Mappings</th><th>Actions</th></tr></thead>
            {loading ? <TableSkeleton rows={5} cols={7} /> : (
              <tbody>
                {skus.length === 0 ? (
                  <tr><td colSpan={7}><EmptyState message="No SKUs yet" action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add SKU</button>} /></td></tr>
                ) : skus.map(s => (
                  <tr key={s.id}>
                    <td><code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{s.sku_code}</code></td>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td>{s.category || '—'}</td>
                    <td>₨{Number(s.current_cost_price).toLocaleString()}</td>
                    <td style={{ color: s.stock_on_hand <= s.low_stock_threshold ? 'var(--danger)' : 'inherit', fontWeight: s.stock_on_hand <= s.low_stock_threshold ? 600 : 400 }}>{s.stock_on_hand}</td>
                    <td><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.sku_name_mappings?.filter(m => m.is_active)?.length || 0} mapped</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary" onClick={() => openEdit(s)} title="Edit"><Pencil size={13} /></button>
                        <button className="btn btn-secondary" onClick={() => openMapping(s)} title="Mappings"><Link size={13} /></button>
                        <button className="btn btn-secondary" onClick={() => openHistory(s)} title="Cost History"><History size={13} /></button>
                        <button className="btn btn-danger" onClick={() => del(s.id)} title="Delete"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
        <Pagination page={page} total={total} limit={20} onPageChange={setPage} />
      </div>

      {/* Add/Edit SKU Modal */}
      {modal && (
        <Modal title={editing ? 'Edit SKU' : 'Add SKU'} onClose={() => setModal(false)}>
          <form onSubmit={save}>
            <FormRow label="SKU Code"><input className="input" placeholder="e.g. WAL-BLK-M" value={form.sku_code} onChange={e => setForm({ ...form, sku_code: e.target.value })} required /></FormRow>
            <FormRow label="Product Name"><input className="input" placeholder="e.g. Black Wallet Medium" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></FormRow>
            <FormRow label="Category"><input className="input" placeholder="e.g. Wallets" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></FormRow>
            <FormRow label="Cost Price (₨)"><input className="input" type="number" placeholder="0" value={form.current_cost_price} onChange={e => setForm({ ...form, current_cost_price: e.target.value })} /></FormRow>
            <FormRow label="Low Stock Alert Threshold"><input className="input" type="number" value={form.low_stock_threshold} onChange={e => setForm({ ...form, low_stock_threshold: e.target.value })} /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Mapping Modal */}
      {mappingModal && selectedSku && (
        <Modal title={`Mappings — ${selectedSku.name}`} onClose={() => setMappingModal(false)}>
          {selectedSku.sku_name_mappings?.filter(m => m.is_active)?.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              {selectedSku.sku_name_mappings.filter(m => m.is_active).map(m => (
                <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                  <div><span style={{ color: 'var(--text-muted)', marginRight: 8 }}>{m.source}:</span>{m.mapped_name}</div>
                  <button className="btn btn-danger" style={{ padding: '4px 8px' }} onClick={() => removeMapping(m.id)}><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={addMapping}>
            <FormRow label="Source">
              <select className="input" value={mapForm.source} onChange={e => setMapForm({ ...mapForm, source: e.target.value })}>
                <option value="shopify">Shopify</option>
                <option value="courier">Courier</option>
                <option value="supplier">Supplier</option>
              </select>
            </FormRow>
            <FormRow label="Name as it appears in that source">
              <input className="input" placeholder="e.g. Wallet BLK Medium" value={mapForm.mapped_name} onChange={e => setMapForm({ ...mapForm, mapped_name: e.target.value })} required />
            </FormRow>
            {mapForm.source === 'shopify' && (
              <FormRow label="Store (optional)">
                <select className="input" value={mapForm.store_id} onChange={e => setMapForm({ ...mapForm, store_id: e.target.value })}>
                  <option value="">All Stores</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </FormRow>
            )}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setMappingModal(false)}>Close</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding...' : 'Add Mapping'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cost History Modal */}
      {historyModal && selectedSku && (
        <Modal title={`Cost History — ${selectedSku.name}`} onClose={() => setHistoryModal(false)}>
          {history.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No cost history yet.</p> : (
            <table style={{ width: '100%', fontSize: 14 }}>
              <thead><tr><th style={{ textAlign: 'left', paddingBottom: 8 }}>Date</th><th style={{ textAlign: 'left', paddingBottom: 8 }}>Cost Price</th><th style={{ textAlign: 'left', paddingBottom: 8 }}>Note</th></tr></thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td style={{ padding: '6px 0' }}>{h.effective_from}</td>
                    <td>₨{Number(h.cost_price).toLocaleString()}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{h.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <button className="btn btn-secondary" onClick={() => setHistoryModal(false)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
