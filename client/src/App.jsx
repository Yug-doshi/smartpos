import { Navigate, Route, Routes } from 'react-router-dom';

import Layout from './components/common/Layout';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ROLE_GROUPS } from './lib/constants';
import AIAnalyticsPage from './pages/ai/AIAnalyticsPage';
import CategoriesPage from './pages/categories/CategoriesPage';
import CustomersPage from './pages/customers/CustomersPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import EmployeesPage from './pages/employees/EmployeesPage';
import ExpensesPage from './pages/expenses/ExpensesPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import LoginPage from './pages/auth/LoginPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import InventoryPage from './pages/inventory/InventoryPage';
import POSPage from './pages/pos/POSPage';
import NotFound from './pages/NotFound';
import ProductsPage from './pages/products/ProductsPage';
import ProfilePage from './pages/profile/ProfilePage';
import ReportsPage from './pages/reports/ReportsPage';
import SuppliersPage from './pages/suppliers/SuppliersPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />

          <Route element={<ProtectedRoute roles={ROLE_GROUPS.billing} />}>
            <Route path="pos" element={<POSPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={ROLE_GROUPS.catalog} />}>
            <Route path="products" element={<ProductsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="suppliers" element={<SuppliersPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={ROLE_GROUPS.all} />}>
            <Route path="customers" element={<CustomersPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={ROLE_GROUPS.admin} />}>
            <Route path="employees" element={<EmployeesPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={ROLE_GROUPS.finance} />}>
            <Route path="expenses" element={<ExpensesPage />} />
            <Route path="reports" element={<ReportsPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={ROLE_GROUPS.ai} />}>
            <Route path="ai-analytics" element={<AIAnalyticsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
