import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingBag, Truck, Package, TrendingUp, DollarSign, Settings, LogOut, Menu, X, AlertCircle, Store, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/orders', icon: ShoppingBag, label: 'Orders' },
  { to: '/courier', icon: Truck, label: 'Courier' },
  { to: '/inventory', icon: Package, label: 'Inventory' },
  { to: '/ads', icon: TrendingUp, label: 'Ads Spend' },
  { to: '/expenses', icon: DollarSign, label: 'Expenses' },
  { to: '/skus', icon: Tag, label: 'Item Master' },
  { to: '/stores', icon: Store, label: 'Stores' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Layout({ children, pendingCount = 0 }) {
  const { business, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div>
      {/* Mobile toggle */}
      <button onClick={() => setOpen(!open)} style={{ position: 'fixed', top: 16, left: 16, zIndex: 200, background: 'white', border: '1px solid var(--border)', borderRadius: 8, padding: 8, display: 'none' }} className="mobile-menu-btn">
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      <div className={`sidebar ${open ? 'open' : ''}`}>
        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>EcomFinance</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{business?.name}</div>
        </div>

        {/* Pending actions alert */}
        {pendingCount > 0 && (
          <div style={{ margin: '12px 12px 0', background: '#fee2e2', borderRadius: 8, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#b91c1c' }}>
            <AlertCircle size={14} />
            {pendingCount} pending actions
          </div>
        )}

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end={to === '/'}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 8,
                fontSize: 14, fontWeight: 500, textDecoration: 'none', marginBottom: 2,
                background: isActive ? '#eff6ff' : 'transparent',
                color: isActive ? 'var(--primary)' : 'var(--text-muted)',
              })}
              onClick={() => setOpen(false)}
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      <main className="main-content">{children}</main>
    </div>
  );
}
