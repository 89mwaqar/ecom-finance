import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { business } = useAuth();
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 24 }}>Settings</h1>
      <div className="card" style={{ maxWidth: 500 }}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Business Name</div>
          <div style={{ fontWeight: 500 }}>{business?.name}</div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Email</div>
          <div>{business?.email}</div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Currency</div>
          <div>{business?.currency}</div>
        </div>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Subscription</div>
          <div><span className={`badge ${business?.subscription_status === 'active' ? 'badge-green' : 'badge-blue'}`}>{business?.subscription_status}</span></div>
        </div>
      </div>
    </div>
  );
}
