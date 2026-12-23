import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { Layout } from '@/components/layout/Layout';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { LandlordDashboard } from '@/features/landlord/Dashboard';
import { PropertiesPage } from '@/features/landlord/PropertiesPage';
import { PropertyDetailPage } from '@/features/landlord/PropertyDetailPage';
import { TenantsPage } from '@/features/landlord/TenantsPage';
import { TenantDetailPage } from '@/features/landlord/TenantDetailPage';
import { RentPage } from '@/features/landlord/RentPage';
import { DocumentsPage } from '@/features/landlord/DocumentsPage';
import { ProfilePage } from '@/features/landlord/ProfilePage';
import { SettingsPage } from '@/features/landlord/SettingsPage';
import { TenantDashboard } from '@/features/tenant/TenantDashboard';
import { TenantPropertyPage } from '@/features/tenant/TenantPropertyPage';
import { TenantRentPage } from '@/features/tenant/TenantRentPage';
import { TenantDocumentsPage } from '@/features/tenant/TenantDocumentsPage';
import { TenantProfilePage } from '@/features/tenant/TenantProfilePage';
import { LoadingScreen } from '@/components/ui/LoadingScreen';

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: ('landlord' | 'tenant')[];
}) {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user!.role)) {
    return <Navigate to={user!.role === 'landlord' ? '/landlord' : '/tenant'} replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'landlord' ? '/landlord' : '/tenant'} replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />

      {/* Landlord routes */}
      <Route
        path="/landlord/*"
        element={
          <ProtectedRoute allowedRoles={['landlord']}>
            <Layout role="landlord" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<LandlordDashboard />} />
        <Route path="properties" element={<PropertiesPage />} />
        <Route path="properties/:propertyId" element={<PropertyDetailPage />} />
        <Route path="tenants" element={<TenantsPage />} />
        <Route path="tenants/:tenantId" element={<TenantDetailPage />} />
        <Route path="rent" element={<RentPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Tenant routes */}
      <Route
        path="/tenant/*"
        element={
          <ProtectedRoute allowedRoles={['tenant']}>
            <Layout role="tenant" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<TenantDashboard />} />
        <Route path="property" element={<TenantPropertyPage />} />
        <Route path="rent" element={<TenantRentPage />} />
        <Route path="documents" element={<TenantDocumentsPage />} />
        <Route path="profile" element={<TenantProfilePage />} />
      </Route>

      {/* Root redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;