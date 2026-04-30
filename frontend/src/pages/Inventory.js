import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, TableSkeleton, Pagination } from '../components/UI';
import { Plus, ArrowUpCircle, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n || 0).toLocaleString();

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [addStockModal, setAddStockModal] = useState(false);
  const [adjustModal, setAdjustModal] = useState(false);
  const [selectedSku, setSelectedSku] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [addForm, setAddForm] = useState({ quantity: '', cost_price: '', note: '', movement_date: new Date().toISOString().split('T')[0] });
  const [adjForm, setAdjForm] = useState({ new_quantity: '', note: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory?page=${page}&limit=20`);
      setItems(res.data.data); setTotal(res.data.pagination.total);
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const openAdd = (sku) => { setSelectedSku(sku); setAddForm({ quantity: '', cost_price: sku.current_cost_price || '', note: '', movement_date: new Date().toISOString().split('T')[0] }); setAddStockModal(true); };
  const openAdj = (sku) => { setSelectedSku(sku); setAdjForm({ new_quantity: sku.stock_on_hand, note: '' }); setAdjustModal(true); };

  const saveAdd = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try { await api.post('/inventory/add-stock', { sku_id: selectedSku.id, ...addForm }); toast.success('Stock added'); setAddStockModal(false); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const saveAdj = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try { await api.post('/inventory/adjust', { sku_id: selectedSku.id, ...adjForm }); toast.success('Stock adjusted'); setAdjustModal(false); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  return (
    <div>
      <PageHeader title="Inventory" />
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Stock</th><th>Cost Price</th><th>Stock Value</th><th>Actions</th></tr></thead>
            {loading ? <TableSkeleton rows={5} cols={7} /> : (
              <tbody>
                {items.length === 0 ? <tr><td colSpan={7}><EmptyState message="No inventory. Add SKUs first." /></td></tr> :
                  items.map(s => (
                    <tr key={s.id}>
                      <td><code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{s.sku_code}</code></td>
                      <td style={{ fontWeight: 500 }}>{s.name}</td>
                      <td>{s.category || '—'}</td>
                      <td>
                        <span style={{ fontWeight: 600, color: s.stock_on_hand <= s.low_stock_threshold ? 'var(--danger)' : s.stock_on_hand <= s.low_stock_threshold * 2 ? 'var(--warning)' : 'var(--success)' }}>
                          {s.stock_on_hand}
                          {s.stock_on_hand <= s.low_stock_threshold && <span style={{ fontSize: 11, marginLeft: 4 }}>⚠ Low</span>}
                        </span>
                      </td>
                      <td>₨{fmt(s.current_cost_price)}</td>
                      <td>₨{fmt(s.stock_on_hand * s.current_cost_price)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-success" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => openAdd(s)}><ArrowUpCircle size={13} /> Add</button>
                          <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => openAdj(s)}><SlidersHorizontal size={13} /> Adjust</button>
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

      {addStockModal && selectedSku && (
        <Modal title={`Add Stock — ${selectedSku.name}`} onClose={() => setAddStockModal(false)}>
          <form onSubmit={saveAdd}>
            <FormRow label="Quantity"><input type="number" className="input" value={addForm.quantity} onChange={e => setAddForm({ ...addForm, quantity: e.target.value })} required min="1" /></FormRow>
            <FormRow label="Cost Price (₨) — leave blank to keep current"><input type="number" className="input" value={addForm.cost_price} onChange={e => setAddForm({ ...addForm, cost_price: e.target.value })} /></FormRow>
            <FormRow label="Date"><input type="date" className="input" value={addForm.movement_date} onChange={e => setAddForm({ ...addForm, movement_date: e.target.value })} /></FormRow>
            <FormRow label="Note"><input className="input" value={addForm.note} onChange={e => setAddForm({ ...addForm, note: e.target.value })} placeholder="Supplier, PO number..." /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setAddStockModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Add Stock'}</button>
            </div>
          </form>
        </Modal>
      )}

      {adjustModal && selectedSku && (
        <Modal title={`Adjust Stock — ${selectedSku.name}`} onClose={() => setAdjustModal(false)}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Current stock: <b>{selectedSku.stock_on_hand}</b></p>
          <form onSubmit={saveAdj}>
            <FormRow label="New Quantity"><input type="number" className="input" value={adjForm.new_quantity} onChange={e => setAdjForm({ ...adjForm, new_quantity: e.target.value })} required min="0" /></FormRow>
            <FormRow label="Reason"><input className="input" value={adjForm.note} onChange={e => setAdjForm({ ...adjForm, note: e.target.value })} placeholder="Stock count correction, damage..." required /></FormRow>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setAdjustModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Adjust'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
