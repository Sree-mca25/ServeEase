import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { NotificationsView } from './components/NotificationsView';
import { ProfileSettingsView } from './components/ProfileSettingsView';

// Public pages
import { HomePage } from './pages/public/HomePage';
import { ServicesPage } from './pages/public/ServicesPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';

// Customer pages
import { CustomerLayout } from './pages/customer/CustomerLayout';
import { CustomerOverviewPage } from './pages/customer/CustomerOverviewPage';
import { BrowseServicesPage } from './pages/customer/BrowseServicesPage';
import { SearchProvidersPage } from './pages/customer/SearchProvidersPage';
import { ProviderProfilePage } from './pages/customer/ProviderProfilePage';
import { BookingFlowPage } from './pages/customer/BookingFlowPage';
import { CustomerBookingsPage } from './pages/customer/CustomerBookingsPage';
import { BookingDetailsPage } from './pages/customer/BookingDetailsPage';
import { CustomerReviewsPage } from './pages/customer/CustomerReviewsPage';

// Provider pages
import { ProviderLayout } from './pages/provider/ProviderLayout';
import { ProviderOverviewPage } from './pages/provider/ProviderOverviewPage';
import { ProviderBookingsPage } from './pages/provider/ProviderBookingsPage';
import { ProviderServicesPage } from './pages/provider/ProviderServicesPage';
import { ProviderAvailabilityPage } from './pages/provider/ProviderAvailabilityPage';
import { ProviderReviewsPage, ProviderProfileSettingsPage } from './pages/provider/ProviderExtraPages';

// Admin pages
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import {
  AdminBookingsPage,
  AdminCategoriesPage,
  AdminComplaintsPage,
  AdminProvidersPage,
  AdminServicesPage,
  AdminUsersPage,
} from './pages/admin/AdminTablesPages';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer routes */}
            <Route path="/customer" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerOverviewPage /></ProtectedRoute>} />
            <Route path="/customer/browse" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><BrowseServicesPage /></ProtectedRoute>} />
            <Route path="/customer/providers" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><SearchProvidersPage /></ProtectedRoute>} />
            <Route path="/customer/providers/:id" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><ProviderProfilePage /></ProtectedRoute>} />
            <Route path="/customer/book/:serviceId" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><BookingFlowPage /></ProtectedRoute>} />
            <Route path="/customer/bookings" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerBookingsPage /></ProtectedRoute>} />
            <Route path="/customer/bookings/:id" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><BookingDetailsPage /></ProtectedRoute>} />
            <Route path="/customer/history" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerBookingsPage historyOnly /></ProtectedRoute>} />
            <Route path="/customer/reviews" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerReviewsPage /></ProtectedRoute>} />
            <Route path="/customer/notifications" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerLayout title="Notifications"><NotificationsView /></CustomerLayout></ProtectedRoute>} />
            <Route path="/customer/settings" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerLayout title="Profile settings"><ProfileSettingsView /></CustomerLayout></ProtectedRoute>} />

            {/* Provider routes */}
            <Route path="/provider" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderOverviewPage /></ProtectedRoute>} />
            <Route path="/provider/requests" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderBookingsPage mode="requests" /></ProtectedRoute>} />
            <Route path="/provider/services" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderServicesPage /></ProtectedRoute>} />
            <Route path="/provider/availability" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderAvailabilityPage /></ProtectedRoute>} />
            <Route path="/provider/active" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderBookingsPage mode="active" /></ProtectedRoute>} />
            <Route path="/provider/completed" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderBookingsPage mode="completed" /></ProtectedRoute>} />
            <Route path="/provider/reviews" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderReviewsPage /></ProtectedRoute>} />
            <Route path="/provider/notifications" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderLayout title="Notifications"><NotificationsView /></ProviderLayout></ProtectedRoute>} />
            <Route path="/provider/settings" element={<ProtectedRoute allowedRoles={['SERVICE_PROVIDER']}><ProviderProfileSettingsPage /></ProtectedRoute>} />

            {/* Admin routes */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUsersPage /></ProtectedRoute>} />
            <Route path="/admin/providers" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminProvidersPage /></ProtectedRoute>} />
            <Route path="/admin/approvals" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminProvidersPage pendingOnly /></ProtectedRoute>} />
            <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminCategoriesPage /></ProtectedRoute>} />
            <Route path="/admin/services" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminServicesPage /></ProtectedRoute>} />
            <Route path="/admin/bookings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminBookingsPage /></ProtectedRoute>} />
            <Route path="/admin/complaints" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminComplaintsPage /></ProtectedRoute>} />
            <Route path="/admin/notifications" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLayout title="Notifications"><NotificationsView /></AdminLayout></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLayout title="Settings"><ProfileSettingsView /></AdminLayout></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
