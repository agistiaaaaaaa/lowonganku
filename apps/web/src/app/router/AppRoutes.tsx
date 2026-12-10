import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import { PageLoader } from '../../components/ui/Loading';
import { PublicLayout } from '../layouts/PublicLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { GuestRoute, ProtectedRoute } from './guards';
import { LandingPage } from '../../pages/public/LandingPage';
import { JobsPage } from '../../pages/public/JobsPage';
import { JobDetailPage } from '../../pages/public/JobDetailPage';
import { NotFoundPage } from '../../pages/public/NotFoundPage';
import { LoginPage } from '../../pages/auth/LoginPage';
import { RegisterPage } from '../../pages/auth/RegisterPage';

// Dashboard dimuat terpisah per role (code splitting): pengunjung publik tidak mengunduhnya.
const SeekerDashboard = lazy(() => import('../../pages/seeker/SeekerDashboard').then((m) => ({ default: m.SeekerDashboard })));
const SeekerProfilePage = lazy(() => import('../../pages/seeker/SeekerProfilePage').then((m) => ({ default: m.SeekerProfilePage })));
const SeekerJobsPage = lazy(() => import('../../pages/seeker/SeekerJobsPage').then((m) => ({ default: m.SeekerJobsPage })));
const SeekerJobDetailPage = lazy(() => import('../../pages/seeker/SeekerJobsPage').then((m) => ({ default: m.SeekerJobDetailPage })));
const SeekerApplicationsPage = lazy(() => import('../../pages/seeker/SeekerApplicationsPage').then((m) => ({ default: m.SeekerApplicationsPage })));
const SeekerApplicationDetailPage = lazy(() => import('../../pages/seeker/SeekerApplicationDetailPage').then((m) => ({ default: m.SeekerApplicationDetailPage })));
const CompanyDashboard = lazy(() => import('../../pages/company/CompanyDashboard').then((m) => ({ default: m.CompanyDashboard })));
const CompanyProfilePage = lazy(() => import('../../pages/company/CompanyProfilePage').then((m) => ({ default: m.CompanyProfilePage })));
const CompanyJobsPage = lazy(() => import('../../pages/company/CompanyJobsPage').then((m) => ({ default: m.CompanyJobsPage })));
const CompanyJobFormPage = lazy(() => import('../../pages/company/CompanyJobFormPage').then((m) => ({ default: m.CompanyJobFormPage })));
const CompanyApplicantsPage = lazy(() => import('../../pages/company/CompanyApplicantsPage').then((m) => ({ default: m.CompanyApplicantsPage })));
const CompanyApplicantDetailPage = lazy(() => import('../../pages/company/CompanyApplicantDetailPage').then((m) => ({ default: m.CompanyApplicantDetailPage })));

const page = (node: ReactNode) => <Suspense fallback={<PageLoader />}>{node}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="lowongan" element={<JobsPage />} />
        <Route path="lowongan/:id" element={<JobDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="masuk" element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="daftar" element={<GuestRoute><RegisterPage /></GuestRoute>} />

      <Route path="pencari" element={<ProtectedRoute role="PENCARI"><DashboardLayout role="PENCARI" /></ProtectedRoute>}>
        <Route index element={page(<SeekerDashboard />)} />
        <Route path="profil" element={page(<SeekerProfilePage />)} />
        <Route path="lowongan" element={page(<SeekerJobsPage />)} />
        <Route path="lowongan/:id" element={page(<SeekerJobDetailPage />)} />
        <Route path="lamaran" element={page(<SeekerApplicationsPage />)} />
        <Route path="lamaran/:id" element={page(<SeekerApplicationDetailPage />)} />
      </Route>

      <Route path="perusahaan" element={<ProtectedRoute role="PERUSAHAAN"><DashboardLayout role="PERUSAHAAN" /></ProtectedRoute>}>
        <Route index element={page(<CompanyDashboard />)} />
        <Route path="profil" element={page(<CompanyProfilePage />)} />
        <Route path="lowongan" element={page(<CompanyJobsPage />)} />
        <Route path="lowongan/baru" element={page(<CompanyJobFormPage />)} />
        <Route path="lowongan/:id/edit" element={page(<CompanyJobFormPage />)} />
        <Route path="pelamar" element={page(<CompanyApplicantsPage />)} />
        <Route path="pelamar/:id" element={page(<CompanyApplicantDetailPage />)} />
      </Route>
    </Routes>
  );
}
