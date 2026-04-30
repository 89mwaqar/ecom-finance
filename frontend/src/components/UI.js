import { X, AlertCircle, Package } from 'lucide-react';

export function Skeleton({ h = '16px', w = '100%', mb = '0' }) {
  return <div className="skeleton" style={{ height: h, width: w, marginBottom: mb }} />;
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <tbody>
      {Array(rows).fill(0).map((_, i) => (
        <tr key={i}>
          {Array(cols).fill(0).map((_, j) => (
            <td key={j}><Skeleton /></td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

export function EmptyState({ message = 'No data found', action }) {
  return (
    <div className="empty-state">
      <Package size={48} />
      <p>{message}</p>
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 className="modal-title" style={{ margin: 0 }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FormRow({ label, children, error }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: '#374151' }}>{label}</label>
      {children}
      {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>{error}</p>}
    </div>
  );
}

export function Alert({ type = 'error', message }) {
  const colors = { error: '#fee2e2', warning: '#fef9c3', success: '#dcfce7' };
  const textColors = { error: '#b91c1c', warning: '#92400e', success: '#15803d' };
  return (
    <div style={{ background: colors[type], color: textColors[type], padding: '10px 14px', borderRadius: 8, fontSize: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
      <AlertCircle size={16} />
      {message}
    </div>
  );
}

export function Pagination({ page, total, limit, onPageChange }) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end', padding: '12px 0', fontSize: 14 }}>
      <button className="btn btn-secondary" onClick={() => onPageChange(page - 1)} disabled={page === 1}>Prev</button>
      <span style={{ color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
      <button className="btn btn-secondary" onClick={() => onPageChange(page + 1)} disabled={page === totalPages}>Next</button>
    </div>
  );
}

export function Badge({ status }) {
  const map = {
    confirmed: ['badge-blue', 'Confirmed'],
    dispatched: ['badge-yellow', 'Dispatched'],
    delivered: ['badge-green', 'Delivered'],
    return_incoming: ['badge-red', 'Return Coming'],
    return_confirmed: ['badge-gray', 'Returned'],
    cancelled: ['badge-gray', 'Cancelled'],
    open: ['badge-red', 'Open'],
    closed: ['badge-green', 'Closed'],
    trial: ['badge-blue', 'Trial'],
    active: ['badge-green', 'Active'],
    good: ['badge-green', 'Good'],
    damaged: ['badge-red', 'Damaged'],
    wrong_item: ['badge-yellow', 'Wrong Item'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function StatCard({ label, value, sub, valueClass = '' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${valueClass}`}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function PageHeader({ title, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
      <h1 style={{ fontSize: 22, fontWeight: 600 }}>{title}</h1>
      <div style={{ display: 'flex', gap: 8 }}>{children}</div>
    </div>
  );
}
