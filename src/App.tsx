import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './lib/auth';
import { can, type Permission, type User } from './lib/types';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import WarehousePage from './pages/Warehouse';
import WarehouseReports from './pages/WarehouseReports';
import ExpenseReport from './pages/ExpenseReport';
import UsersPage from './pages/Users';
import AuditPage from './pages/Audit';

function home(user: User) {
  return can(user, 'finance.view') ? '/dashboard' : '/warehouse';
}

function Guard({ perm, children }: { perm: Permission; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  return can(user, perm) ? children : <Navigate to={home(user)} replace />;
}

export default function App() {
  const { user } = useAuth();
  if (!user) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Guard perm="finance.view"><Dashboard /></Guard>} />
        <Route path="/expenses" element={<Guard perm="finance.view"><Expenses /></Guard>} />
        <Route path="/warehouse" element={<Guard perm="warehouse.view"><WarehousePage /></Guard>} />
        <Route path="/reports/warehouse" element={<Guard perm="warehouse.view"><WarehouseReports /></Guard>} />
        <Route path="/reports/expenses" element={<Guard perm="finance.view"><ExpenseReport /></Guard>} />
        <Route path="/users" element={<Guard perm="users.manage"><UsersPage /></Guard>} />
        <Route path="/audit" element={<Guard perm="audit.view"><AuditPage /></Guard>} />
        <Route path="*" element={<Navigate to={home(user)} replace />} />
      </Route>
    </Routes>
  );
}
