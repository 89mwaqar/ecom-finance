import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { PageHeader, Modal, FormRow, EmptyState, TableSkeleton, Pagination, Badge, Alert } from '../components/UI';
import { Upload, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n || 0).toLocaleString();

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [stores, setStores] = useState([]);
  const [storeId, setStoreId] = useState('');
  const [uploadModal, setUploadModal] = useState(false);
  const [preview, setPreview] = useState(null);
  const [confirmedRows, setConfirmedRows] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [skus, setSkus] = useState([]);

  useEffect(() => { api.get('/stores').then(r => setStores(r.data.data)).catch(() => {}); api.get('/skus?limit=100').then(r => setSkus(r.data.data)).catch(() => {}); }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (status) params.set('status', status);
      if (storeId) params.set('store_id', storeId);
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      const res = await api.get(`/orders?${params}`);
      setOrders(res.data.data); setTotal(res.data.pagination.total);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [page, status, storeId, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, storeId, dateFrom, dateTo]);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post('/orders/preview-csv', fd);
      setPreview(res.data);
      setConfirmedRows(res.data.data.filter(r => !r.is_duplicate).map(r => ({ ...r, skip: false, sku_id: r.matched_sku?.id || '' })));
    } catch (err) { toast.error(err.response?.data?.message || 'Upload failed'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const doImport = async () => {
    if (!storeId) { toast.error('Select a store first'); return; }
    if (importing) return;
    setImporting(true);
    try {
      const rows = confirmedRows.filter(r => !r.skip).map(r => ({
        order_id: r.order_id,
        order_date: r.raw['Created at']?.split('T')[0] || r.raw['Date'] || new Date().toISOString().split('T')[0],
        customer_name: r.raw['Billing Name'] || r.raw['Customer'] || '',
        customer_city: r.raw['Billing City'] || r.raw['City'] || '',
        customer_phone: r.raw['Billing Phone'] || r.raw['Phone'] || '',
        payment_method: r.raw['Payment Method'] === 'Cash on Delivery' ? 'cod' : 'prepaid',
        gross_amount: parseFloat(r.raw['Total'] || r.raw['Subtotal'] || 0),
        discount_amount: parseFloat(r.raw['Discount Amount'] || 0),
        net_amount: parseFloat(r.raw['Total'] || 0),
        items: [{ product_name_raw: r.product_name, sku_id: r.sku_id || null, quantity: parseInt(r.raw['Lineitem quantity'] || 1), unit_price: parseFloat(r.raw['Lineitem price'] || 0), unit_cost: 0, }]
      }));
      const res = await api.post('/orders/import', { store_id: storeId, confirmed_rows: rows });
      toast.success(`Imported ${res.data.data.imported} orders`);
      setUploadModal(false); setPreview(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Import failed'); }
    finally { setImporting(false); }
  };

  return (
    <div>
      <PageHeader title="Orders">
        <button className="btn btn-primary" onClick={() => setUploadModal(true)}><Upload size={16} /> Upload CSV</button>
      </PageHeader>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <select className="input" style={{ width: 160 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="confirmed">Confirmed</option>
          <option value="dispatched">Dispatched</option>
          <option value="delivered">Delivered</option>
          <option value="return_incoming">Return Coming</option>
          <option value="return_confirmed">Returned</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="input" style={{ width: 160 }} value={storeId} onChange={e => setStoreId(e.target.value)}>
          <option value="">All Stores</option>
          {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input type="date" className="input" style={{ width: 160 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        <input type="date" className="input" style={{ width: 160 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order ID</th><th>Date</th><th>Customer</th><th>City</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
            {loading ? <TableSkeleton rows={5} cols={7} /> : (
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={7}><EmptyState message="No orders found" action={<button className="btn btn-primary" onClick={() => setUploadModal(true)}><Upload size={14} /> Upload CSV</button>} /></td></tr>
                ) : orders.map(o => (
                  <tr key={o.id}>
                    <td><code style={{ fontSize: 12 }}>{o.shopify_order_id}</code></td>
                    <td>{o.order_date}</td>
                    <td>{o.customer_name}</td>
                    <td>{o.customer_city}</td>
                    <td>₨{fmt(o.net_amount)}</td>
                    <td><span className={`badge ${o.payment_method === 'cod' ? 'badge-yellow' : 'badge-green'}`}>{o.payment_method?.toUpperCase()}</span></td>
                    <td><Badge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
        <Pagination page={page} total={total} limit={20} onPageChange={setPage} />
      </div>

      {/* Upload Modal */}
      {uploadModal && (
        <Modal title="Upload Orders CSV" onClose={() => { setUploadModal(false); setPreview(null); }}>
          <FormRow label="Store">
            <select className="input" value={storeId} onChange={e => setStoreId(e.target.value)} required>
              <option value="">Select store...</option>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </FormRow>
          <FormRow label="Shopify CSV File">
            <input type="file" accept=".csv" onChange={handleFile} disabled={uploading} />
          </FormRow>
          {uploading && <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Parsing file...</p>}

          {preview && (
            <div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12, fontSize: 13 }}>
                <span>Total: <b>{preview.total}</b></span>
                <span style={{ color: 'var(--danger)' }}>Duplicates: <b>{preview.duplicates}</b></span>
                <span style={{ color: 'var(--warning)' }}>Unmapped: <b>{preview.unmapped}</b></span>
              </div>
              {preview.unmapped > 0 && <div style={{ marginBottom: 12 }}><Alert type="warning" message="Some products couldn't be matched to SKUs. Please map them below." /></div>}
              <div style={{ maxHeight: 300, overflowY: 'auto', fontSize: 13 }}>
                {confirmedRows.map((row, i) => (
                  <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <input type="checkbox" checked={!row.skip} onChange={e => { const r = [...confirmedRows]; r[i].skip = !e.target.checked; setConfirmedRows(r); }} />
                    <span style={{ flex: 1, minWidth: 150 }}>{row.order_id} — {row.product_name}</span>
                    {!row.matched_sku ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <AlertTriangle size={14} color="var(--warning)" />
                        <select className="input" style={{ width: 180, fontSize: 12 }} value={row.sku_id || ''} onChange={e => { const r = [...confirmedRows]; r[i].sku_id = e.target.value; setConfirmedRows(r); }}>
                          <option value="">Map to SKU...</option>
                          {skus.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          {row.fuzzy_matches?.map(s => <option key={`f-${s.id}`} value={s.id}>🔮 {s.name}</option>)}
                        </select>
                      </div>
                    ) : <span style={{ fontSize: 12, color: 'var(--success)' }}>✓ {row.matched_sku.name}</span>}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
                <button className="btn btn-secondary" onClick={() => setPreview(null)}>Back</button>
                <button className="btn btn-primary" onClick={doImport} disabled={importing}>{importing ? 'Importing...' : `Import ${confirmedRows.filter(r => !r.skip).length} Orders`}</button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
