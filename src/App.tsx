import React, { Suspense, useEffect, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import HomePage from './pages/HomePage';
import ErrorBoundary from '@/components/ErrorBoundary';

const queryClient = new QueryClient();

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const DoctorsPage = lazy(() => import('./pages/DoctorsPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const AppointmentBookingPage = lazy(() => import('./pages/AppointmentBookingPage'));
const AppointmentPage = lazy(() => import('./pages/AppointmentPage'));
const PatientDashboard = lazy(() => import('./pages/PatientDashboard'));
const DoctorDashboard = lazy(() => import('./pages/DoctorDashboard'));
const DoctorAppointmentsPage = lazy(() => import('./pages/DoctorAppointmentsPage'));
const DoctorRecordsPage = lazy(() => import('./pages/DoctorRecordsPage'));
const DoctorProfilePage = lazy(() => import('./pages/DoctorProfilePage'));
const ResourcesCenter = lazy(() => import('./pages/ResourcesCenter'));
const LabResultsCenter = lazy(() => import('./pages/LabResultsCenter'));
const DoctorMessagesPage = lazy(() => import('./pages/DoctorMessagesPage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const PatientsPage = lazy(() => import('./pages/PatientsPage'));
const ReportsAnalyticsPage = lazy(() => import('./pages/ReportsAnalyticsPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const UnauthorizedPage = lazy(() => import('./pages/UnauthorizedPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const AdminStaffPage = lazy(() => import('./pages/AdminStaffPage'));
const AdminAppointmentsPage = lazy(() => import('./pages/AdminAppointmentsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/AdminAnalyticsPage'));
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'));
const MedicalRecordsPage = lazy(() => import('./pages/MedicalRecordsPage'));
const VideoCallPage = lazy(() => import('./pages/VideoCallPage'));
const WaitingRoom = lazy(() => import('./pages/WaitingRoom'));
const PrivacyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.TermsPage })));
const SitemapPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.SitemapPage })));
const ForgotPasswordPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ForgotPasswordPage })));

const TITLES: Array<[RegExp, string]> = [
  [/^\/$/, 'SmartCare — Telehealth workflow demo'],
  [/^\/about/, 'About — SmartCare demo'],
  [/^\/services/, 'Services — SmartCare demo'],
  [/^\/doctors\/[^/]+/, 'Doctor profile — SmartCare demo'],
  [/^\/doctors/, 'Doctors — SmartCare demo'],
  [/^\/contact/, 'Contact — SmartCare demo'],
  [/^\/(login|register|forgot-password)/, 'Sign in — SmartCare demo'],
  [/^\/privacy/, 'Demo privacy statement — SmartCare'],
  [/^\/terms/, 'Demo terms of use — SmartCare'],
  [/^\/sitemap/, 'Sitemap — SmartCare demo'],
];

function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    const match = TITLES.find(([re]) => re.test(location.pathname));
    document.title = match ? match[1] : 'SmartCare — Demo portal';
  }, [location.pathname]);
  return null;
}

const LoggedOutRedirect = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  if (user) {
    const dest = user.role === 'patient' ? '/patient/dashboard' : user.role === 'doctor' ? '/doctor/dashboard' : user.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    return <Navigate to={dest} replace />;
  }
  return <>{children}</>;
};

const App = (): JSX.Element => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <ErrorBoundary>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <RouteEffects />
            <Suspense fallback={
              <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
                  <p className="text-sm text-muted-foreground">Loading SmartCare...</p>
                </div>
              </div>
            }>
              <Routes>
                {/* Public */}
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/doctors" element={<DoctorsPage />} />
                <Route path="/doctors/:id" element={<DoctorProfilePage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/sitemap" element={<SitemapPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                {/* Auth */}
                <Route path="/login" element={<LoggedOutRedirect><LoginPage /></LoggedOutRedirect>} />
                <Route path="/register" element={<LoggedOutRedirect><RegisterPage /></LoggedOutRedirect>} />

                {/* Shared clinical pages */}
                <Route path="/video-call" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><VideoCallPage /></ProtectedRoute>} />
                <Route path="/waiting-room" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><WaitingRoom /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/appointments" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><AppointmentPage /></ProtectedRoute>} />
                <Route path="/book-appointment" element={<ProtectedRoute allowedRoles={['patient']}><AppointmentBookingPage /></ProtectedRoute>} />

                {/* Patient */}
                <Route path="/patient/dashboard" element={<ProtectedRoute allowedRoles={['patient']}><PatientDashboard /></ProtectedRoute>} />
                <Route path="/patient/appointments" element={<ProtectedRoute allowedRoles={['patient']}><AppointmentPage /></ProtectedRoute>} />
                <Route path="/patient/medical-records" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><MedicalRecordsPage /></ProtectedRoute>} />
                <Route path="/patient/messages" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><MessagesPage /></ProtectedRoute>} />
                <Route path="/patient/notifications" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><NotificationsPage /></ProtectedRoute>} />
                <Route path="/patient/profile" element={<ProtectedRoute allowedRoles={['patient']}><ProfilePage /></ProtectedRoute>} />
                <Route path="/patient/settings" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><SettingsPage /></ProtectedRoute>} />
                <Route path="/patient/video-call" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><VideoCallPage /></ProtectedRoute>} />
                <Route path="/patient/lab-results" element={<ProtectedRoute allowedRoles={['patient', 'doctor']}><LabResultsCenter /></ProtectedRoute>} />

                {/* Admin */}
                <Route path="/admin-dashboard" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsersPage /></ProtectedRoute>} />
                <Route path="/admin/doctors" element={<ProtectedRoute allowedRoles={['admin']}><AdminStaffPage /></ProtectedRoute>} />
                <Route path="/admin/appointments" element={<ProtectedRoute allowedRoles={['admin']}><AdminAppointmentsPage /></ProtectedRoute>} />
                <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminAnalyticsPage /></ProtectedRoute>} />
                <Route path="/admin/profile" element={<ProtectedRoute allowedRoles={['admin']}><ProfilePage /></ProtectedRoute>} />
                <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><AdminSettingsPage /></ProtectedRoute>} />

                {/* Doctor */}
                <Route path="/patients" element={<ProtectedRoute allowedRoles={['doctor']}><PatientsPage /></ProtectedRoute>} />
                <Route path="/reports-analytics" element={<ProtectedRoute allowedRoles={['doctor']}><ReportsAnalyticsPage /></ProtectedRoute>} />
                <Route path="/doctor/messages" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorMessagesPage /></ProtectedRoute>} />
                <Route path="/doctor/dashboard" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
                <Route path="/doctor/appointments" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorAppointmentsPage /></ProtectedRoute>} />
                <Route path="/doctor/records" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorRecordsPage /></ProtectedRoute>} />
                <Route path="/doctor/notifications" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><NotificationsPage /></ProtectedRoute>} />
                <Route path="/doctor/profile" element={<ProtectedRoute allowedRoles={['doctor', 'admin']}><ProfilePage /></ProtectedRoute>} />
                <Route path="/doctor/settings" element={<ProtectedRoute allowedRoles={['doctor']}><SettingsPage /></ProtectedRoute>} />

                {/* Misc */}
                {/* Financial Hub is removed. Old links recover to the role dashboard. */}
                <Route path="/financial-hub" element={<Navigate to="/dashboard" replace />} />
                <Route path="/resources" element={<ProtectedRoute><ResourcesCenter /></ProtectedRoute>} />
                <Route path="/medical-records" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><MedicalRecordsPage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><ProfilePage /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><SettingsPage /></ProtectedRoute>} />
                <Route path="/messages" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><MessagesPage /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><NotificationsPage /></ProtectedRoute>} />
                <Route path="/teleconsultation" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><VideoCallPage /></ProtectedRoute>} />
                <Route path="/lab-results" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><LabResultsCenter /></ProtectedRoute>} />

                {/* Errors */}
                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ErrorBoundary>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
