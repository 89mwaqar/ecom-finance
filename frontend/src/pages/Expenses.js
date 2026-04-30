import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, TableSkeleton, Pagination } from '../components/UI';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n || 0).toLocaleString();
const CATEGORIES = ['Packing Material', 'Salaries', 'Rent', 'Platform Fees', '3PL', 'Miscellaneous'];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [stores, setStores] = useState([]);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ expense_date: new Date().toISOString().split('T')[0], category: 'Miscellaneous', description: '', amount: '', expense_type: 'lumpsum', per_order_rate: '', store_id: '', is_recurring: false, recurrence: '' });

  useEffect(() => { api.get('/stores').then(r => setStores(r.data.data)).catch(() => {}); }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      const res = await api.get(`/expenses?${params}`);
      setExpenses(res.data.data); setTotal(res.data.pagination.total);
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  }, [page, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [dateFrom, dateTo]);

  const openAdd = () => { setEditing(null); setForm({ expense_date: new Date().toISOString().split('T')[0], category: 'Miscellaneous', description: '', amount: '', expense_type: 'lumpsum', per_order_rate: '', store_id: '', is_recurring: false, recurrence: '' }); setModal(true); };
  const openEdit = (e) => { setEditing(e); setForm({ expense_date: e.expense_date, category: e.category, description: e.description || '', amount: e.amount, expense_type: e.expense_type, per_order_rate: e.per_order_rate || '', store_id: e.store_id || '', is_recurring: e.is_recurring, recurrence: e.recurrence || '' }); setModal(true); };

  const save = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (editing) await api.put(`/expenses/${editing.id}`, form);
      else await api.post('/expenses', form);
      toast.success('Saved'); setModal(false); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const del = async (id) => {
    if (!window.confirm('Delete?')) return;
    try { await api.delete(`/expenses/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <PageHeader title="Expenses">
        <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Expense</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <input type="date" className="input" style={{ width: 160 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        <input type="date" className="input" style={{ width: 160 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Type</th><th>Actions</th></tr></thead>
            {loading ? <TableSkeleton rows={5} cols={6} /> : (
              <tbody>
                {expenses.length === 0 ? (
                  <tr><td colSpan={6}><EmptyState message="No expenses yet" action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add</button>} /></td></tr>
                ) : expenses.map(e => (
                  <tr key={e.id}>
                    <td>{e.expense_date}</td>
                    <td><span className="badge badge-gray">{e.category}</span></td>
                    <td>{e.description || '—'}</td>
                    <td>₨{fmt(e.amount)}</td>
                    <td>{e.expense_type}</td>
                    <td><div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary" onClick={() => openEdit(e)}><Pencil size={13} /></button>
                      <button className="btn btn-danger" onClick={() => del(e.id)}><Trash2 size={13} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
        <Pagination page={page} total={total} limit={20} onPageChange={setPage} />
      </div>

      {modal && (
        <Modal title={editing ? 'Edit Expense' : 'Add Expense'} onClose={() => setModal(false)}>
          <form onSubmit={save}>
            <FormRow label="Date"><input type="date" className="input" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} required /></FormRow>
            <FormRow label="Category">
              <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormRow>
            <FormRow label="Description"><input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></FormRow>
            <FormRow label="Amount (₨)"><input type="number" className="input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required /></FormRow>
            <FormRow label="Type">
              <select className="input" value={form.expense_type} onChange={e => setForm({ ...form, expense_type: e.target.value })}>
                <option value="lumpsum">Lumpsum</option>
                <option value="per_order">Per Order</option>
              </select>
            </FormRow>
            {form.expense_type === 'per_order' && <FormRow label="Rate per Order (₨)"><input type="number" className="input" value={form.per_order_rate} onChange={e => setForm({ ...form, per_order_rate: e.target.value })} /></FormRow>}
            <FormRow label="Store (optional)">
              <select className="input" value={form.store_id} onChange={e => setForm({ ...form, store_id: e.target.value })}>
                <option value="">All Stores</option>
                {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </FormRow>
            <FormRow label="Recurring?">
              <select className="input" value={form.is_recurring ? form.recurrence : ''} onChange={e => setForm({ ...form, is_recurring: !!e.target.value, recurrence: e.target.value })}>
                <option value="">No</option>
                <option value="weekly">Weekly</option>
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
    </div>
  );
}
