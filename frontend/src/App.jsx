import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/auth_context';

// Pages
import LandingPage from './pages/landing_page';
import LoginPage from './pages/login_page';
import RegisterPage from './pages/register_page';
import DashboardPage from './pages/dashboard_page';
import DocumentDetailPage from './pages/document_detail_page';
import AdminPage from './pages/admin_page';

// Components
import Sidebar from './components/Sidebar';
import { Loader2 } from 'lucide-react';

// Private Route Guard
const PrivateRoute = ({ children }) => {
  const { token, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 gap-4">
        <Loader2 className="animate-spin text-brand-600" size={36} />
        <span className="text-sm text-slate-500">Authenticating...</span>
      </div>
    );
  }
  
  return token ? children : <Navigate to="/login" replace />;
};

// Admin Route Guard
const AdminRoute = ({ children }) => {
  const { token, loading, isAdmin } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 gap-4">
        <Loader2 className="animate-spin text-brand-600" size={36} />
        <span className="text-sm text-slate-500">Checking credentials...</span>
      </div>
    );
  }
  
  return token && isAdmin ? children : <Navigate to="/dashboard" replace />;
};

// Protected Layout (with Sidebar side-by-side)
const ProtectedLayout = ({ children }) => {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Dashboard */}
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <ProtectedLayout>
                  <DashboardPage />
                </ProtectedLayout>
              </PrivateRoute>
            }
          />

          {/* Protected Document Details */}
          <Route
            path="/document/:docId"
            element={
              <PrivateRoute>
                <ProtectedLayout>
                  <DocumentDetailPage />
                </ProtectedLayout>
              </PrivateRoute>
            }
          />

          {/* Protected Admin Console */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <ProtectedLayout>
                  <AdminPage />
                </ProtectedLayout>
              </AdminRoute>
            }
          />

          {/* Redirect all unmatched requests */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
