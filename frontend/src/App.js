import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Login, Register } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Courier from './pages/Courier';
import Inventory from './pages/Inventory';
import Ads from './pages/Ads';
import Expenses from './pages/Expenses';
import Skus from './pages/Skus';
import Stores from './pages/Stores';
import Settings from './pages/Settings';

function PrivateRoute({ children }) {
  const { business, loading } = useAuth();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--text-muted)' }}>Loading...</div>;
  return business ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/*" element={
            <PrivateRoute>
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/courier" element={<Courier />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/ads" element={<Ads />} />
                  <Route path="/expenses" element={<Expenses />} />
                  <Route path="/skus" element={<Skus />} />
                  <Route path="/stores" element={<Stores />} />
                  <Route path="/settings" element={<Settings />} />
                </Routes>
              </Layout>
            </PrivateRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
