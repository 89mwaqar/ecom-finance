import { useState, useEffect } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, Badge, TableSkeleton } from '../components/UI';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Stores() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', platform: 'shopify', connection_type: 'csv', shopify_store_url: '', shopify_api_key: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try { const res = await api.get('/stores'); setStores(res.data.data); }
    catch { toast.error('Failed to load stores'); }
    finally { setLoading(false); }
  };

  const openAdd = () => { setEditing(null); setForm({ name: '', platform: 'shopify', connection_type: 'csv', shopify_store_url: '', shopify_api_key: '' }); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ name: s.name, platform: s.platform, connection_type: s.connection_type, shopify_store_url: s.shopify_store_url || '', shopify_api_key: s.shopify_api_key || '' }); setModal(true); };

  const save = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (editing) await api.put(`/stores/${editing.id}`, form);
      else await api.post('/stores', form);
      toast.success(editing ? 'Store updated' : 'Store added');
      setModal(false); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this store?')) return;
    try { await api.delete(`/stores/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <PageHeader title="Stores">
        <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Store</button>
      </PageHeader>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Platform</th><th>Connection</th><th>Actions</th></tr></thead>
            {loading ? <TableSkeleton rows={3} cols={4} /> : (
              <tbody>
                {stores.length === 0 ? (
                  <tr><td colSpan={4}><EmptyState message="No stores added yet" action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add Store</button>} /></td></tr>
                ) : stores.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td>{s.platform}</td>
                    <td><Badge status={s.connection_type === 'api' ? 'active' : 'confirmed'} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary" onClick={() => openEdit(s)}><Pencil size={14} /></button>
                        <button className="btn btn-danger" onClick={() => del(s.id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {modal && (
        <Modal title={editing ? 'Edit Store' : 'Add Store'} onClose={() => setModal(false)}>
          <form onSubmit={save}>
            <FormRow label="Store Name"><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></FormRow>
            <FormRow label="Platform">
              <select className="input" value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
                <option value="shopify">Shopify</option>
                <option value="other">Other</option>
              </select>
            </FormRow>
            <FormRow label="Connection Type">
              <select className="input" value={form.connection_type} onChange={e => setForm({ ...form, connection_type: e.target.value })}>
                <option value="csv">CSV Upload</option>
                <option value="api">API (Shopify)</option>
              </select>
            </FormRow>
            {form.connection_type === 'api' && <>
              <FormRow label="Store URL"><input className="input" placeholder="yourstore.myshopify.com" value={form.shopify_store_url} onChange={e => setForm({ ...form, shopify_store_url: e.target.value })} /></FormRow>
              <FormRow label="API Key"><input className="input" value={form.shopify_api_key} onChange={e => setForm({ ...form, shopify_api_key: e.target.value })} /></FormRow>
            </>}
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
