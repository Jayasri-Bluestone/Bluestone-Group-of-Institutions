
"use client";

import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, Outlet, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// --- MAIN COMPONENTS ---
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { BusinessFocus } from './components/BusinessFocus';
import { OurPeople } from './components/OurPeople';
import { Logos } from './components/Logos';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import AboutBluestone from './components/AboutBluestone';
import SEO from './components/SEO';


// --- PAGE IMPORTS ---
import { AboutPage } from './components/pages/About';
import { InternationalPreschool } from './components/pages/InternationalPreschool';
import { OverseasConsulting } from './components/pages/OverseasConsulting';
import { IASAcademy } from './components/pages/IASAcademy';
import { PlacementServices } from './components/pages/PlacementServices';
import { TechPark } from './components/pages/TechPark';
import { SportAcademy } from './components/pages/SportAcademy';
import { LanguageHub } from './components/pages/LanguageHub';
import { BusinessIdeas } from './components/pages/BusinessIdeas';
import { OtherServices } from './components/pages/OtherServices';
import PrivacyPolicy from './components/pages/PrivacyPolicy';
import { GalleryPage } from './components/pages/Gallery';
import { CareersPage } from './components/pages/Career';
import StudentDashboard from './components/StudentDashboard/StudentDashboard';

// --- ADMIN CMS IMPORTS (The /admin-login side) ---
import { AdminLogin } from './components/Login/AdminLogin';
import { AdminLayout } from './components/Login/AdminLayout';
import { AdminDashboard } from './components/Login/AdminDashboard';
import { AdminLeads } from './components/Login/AdminLeads';
import { ApprovedLeads } from './components/Login/ApprovedLeads';
import { AdminCareers } from './components/Login/AdminCareer';
import AdminApplicants from './components/Login/AdminApplicants';
import AdminSettings from './components/Login/AdminSettings';
import { AdminMediaManager } from './components/Login/AdminMediaManager';
import AdminTeam from './components/Login/AdminTeam';

// --- PORTAL CRM IMPORTS (The /login side) ---
import Layout from './components/Admin Panel/Layout/Layout';

import DomainPage from './components/Admin Panel/Sidebar/Domain';
import Dashboard from './components/Admin Panel/Sidebar/Dashboard';
import BGILeads from './components/Admin Panel/Sidebar/BGILeads';
import LeadDetails from './components/Admin Panel/Sidebar/LeadDetails';
import UserManagement from './components/Admin Panel/Sidebar/UserManagement';
import StaffManagement from './components/Admin Panel/Sidebar/StaffManagement';
import MediaManagement from './components/Admin Panel/Sidebar/MediaManagement';
import MasterManagement from './components/Admin Panel/Sidebar/MasterManagement';
import LiveFeedManager from './components/Admin Panel/Layout/Notification';
import LiveFeedCalendar from './components/Admin Panel/Layout/LiveFeedCalendar';
import LoginPage from './components/Admin Panel/Login/Login';
import Profile from './components/Admin Panel/Sidebar/Profile';
import UserEfficiency from './components/Admin Panel/Sidebar/UserEfficiency';
import DeletedLeads from './components/Admin Panel/Sidebar/DeletedLeads';
import CountryDetails from './components/Admin Panel/Sidebar/CountryDetails';
import UserLocationTracking from './components/Admin Panel/Sidebar/UserLocationTracking';
import OverseasPipeline from './components/Admin Panel/Sidebar/OverseasPipeline';

import { RequireAuth, RequireTier, RequireStaffWithMultipleDomains } from './components/RequireAuth';

import { API_BASE_URL, API_BASE_URL_PORTAL } from './apiConfig';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Domain Resolver for Portal
const DomainResolver = ({ user }) => {
  const { slug } = useParams();
  const { search } = useLocation();
  const mapping = {
    ias: 'Bluestone IAS Academy',
    techpark: 'Bluestone Techpark',
    overseas: 'Bluestone Overseas',
    placements: 'Bluestone Placements',
    languages: 'Bluestone Language Hub',
    sports: 'Bluestone Elite Sports',
    preschool: 'Bluestone Preschool',
    startup: 'Bluestone Startup',
    'ias-academy': 'Bluestone IAS Academy',
    'bluestone-ias-academy': 'Bluestone IAS Academy',
    'bluestone-techpark': 'Bluestone Techpark',
    'bluestone-overseas': 'Bluestone Overseas',
    'bluestone-placements': 'Bluestone Placements',
    'bluestone-language-hub': 'Bluestone Language Hub',
    'bluestone-elite-sports': 'Bluestone Elite Sports',
    'bluestone-preschool': 'Bluestone Preschool',
    'bluestone-startup': 'Bluestone Startup',
    'lead-center': 'Lead Center',
  };
  const domainName = mapping[slug] || slug.replace(/-/g, ' ');
  return <DomainPage key={`${slug}${search}`} domain={domainName} user={user} />;
};

const LeadDetailsResolver = ({ user }) => {
  const { slug } = useParams();
  const mapping = {
    ias: 'Bluestone IAS Academy',
    techpark: 'Bluestone Techpark',
    overseas: 'Bluestone Overseas',
    placements: 'Bluestone Placements',
    languages: 'Bluestone Language Hub',
    sports: 'Bluestone Elite Sports',
    preschool: 'Bluestone Preschool',
    startup: 'Bluestone Startup',
    'ias-academy': 'Bluestone IAS Academy',
    'bluestone-ias-academy': 'Bluestone IAS Academy',
    'bluestone-techpark': 'Bluestone Techpark',
    'bluestone-overseas': 'Bluestone Overseas',
    'bluestone-placements': 'Bluestone Placements',
    'bluestone-language-hub': 'Bluestone Language Hub',
    'bluestone-elite-sports': 'Bluestone Elite Sports',
    'bluestone-preschool': 'Bluestone Preschool',
    'bluestone-startup': 'Bluestone Startup',
  };
  const domainName = mapping[slug] || slug.replace(/-/g, ' ');
  return <LeadDetails domain={domainName} user={user} />;
};

// Public Layout Wrapper
const PublicLayout = () => (
  <div className="min-h-screen flex flex-col relative">
    <Navbar />
    <main className="flex-grow">
      <Outlet />
    </main>
    <Footer />
    <WhatsAppFloat />
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes cache by default
    },
  },
});

export default function App() {
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [jobs, setJobs] = useState([]); // Initialize jobs state

  // Auth state
  const [auth, setAuth] = useState(() => {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    return (savedUser && savedToken)
      ? { isAuthenticated: true, user: JSON.parse(savedUser) }
      : { isAuthenticated: false, user: null };
  });

  useEffect(() => {
    const timer = setTimeout(() => setIsInitialLoading(false), 700);

    const checkToken = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await fetch(`${API_BASE_URL_PORTAL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            localStorage.setItem('user', JSON.stringify(data));
            setAuth(prev => ({ ...prev, user: data }));
          } else if (res.status === 401 || res.status === 403) {
            // Log out on explicit unauthorized or forbidden token error
            handleLogout();
          }
        } catch (error) {
          // Ignore network/connection errors to prevent auto-logout when database is busy
          console.error("Auth check failed:", error);
        }
      }
    };
    checkToken();

    // 3. Tab Close Beacon (marks user offline immediately)
    const handleUnload = () => {
      const token = localStorage.getItem('token');
      if (token) {
        const url = `${API_BASE_URL_PORTAL}/api/user/offline`;
        // Web Beacon doesn't support headers, so we pass token in body via Blob
        const blob = new Blob([JSON.stringify({ token })], { type: 'application/json' });
        navigator.sendBeacon(url, blob);
      }
    };
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, []);

  const getTier = (user) => {
    if (user?.tier) return user.tier;
    const r = user?.role || '';
    if (['Main Admin', 'MD', 'GM', 'Super Admin'].includes(r)) return 'SUPER_ADMIN';
    if (['TL', 'Coordinator', 'Head', 'Admin', 'Agent Admin', 'Franchise'].includes(r)) return 'ADMIN';
    if (['Staff', 'Agent Staff'].includes(r)) return 'STAFF';
    return 'STAFF';
  };  

  const handleLogin = (userData, token) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    setAuth({ isAuthenticated: true, user: userData });
  };

  const handleLogout = () => {
    localStorage.clear();
    setAuth({ isAuthenticated: false, user: null });
  };

  if (isInitialLoading) {
    return (
      <div className="app-loader flex flex-col items-center justify-center h-screen">
        <div className="app-loader__spinner border-4 border-blue-500 border-t-transparent rounded-full w-12 h-12 animate-spin" />
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
      <ScrollToTop />
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          duration: 2000,
          success: {
            style: {
              background: '#16a34a', /* green-600 */
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#16a34a',
            },
          },
          error: {
            style: {
              background: '#dc2626', /* red-600 */
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#dc2626',
            },
          },
        }}
      />

      <Routes>
        {/* --- 1. PUBLIC WEBSITE ROUTES --- */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={
            <>
              <SEO 
                title="Professional Services in Coimbatore" 
                description="Bluestone Group of Institutions is a leading business conglomerate providing diverse services in education, consulting, technology, and more. Empowering growth through innovation."
              />
              <Hero />
              <BusinessFocus />
              <AboutBluestone />
              <OurPeople />
              <Contact />
              <Logos />
            </>
          } />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/career" element={<CareersPage jobs={jobs} />} />
          <Route path="/international-preschool" element={<InternationalPreschool />} />
          <Route path="/overseas-consulting" element={<OverseasConsulting />} />
          <Route path="/ias-academy" element={<IASAcademy />} />
          <Route path="/placement-services" element={<PlacementServices />} />
          <Route path="/tech-park" element={<TechPark />} />
          <Route path="/sport-academy" element={<SportAcademy />} />
          <Route path="/language-hub" element={<LanguageHub />} />
          <Route path="/business-ideas" element={<BusinessIdeas />} />
          <Route path="/other-services" element={<OtherServices />} />
          <Route path="/bgoi-privacy-policy" element={<PrivacyPolicy />} />
        </Route>

        {/* --- STUDENT DASHBOARD --- */}
        <Route path="/student-dashboard" element={<StudentDashboard />} />

        {/* --- 2. AUTHENTICATION PAGES --- */}
        <Route path="/admin-login" element={<AdminLogin onLoginSuccess={handleLogin} />} />


        {/* --- 3. ADMIN CMS ROUTES (/admin) --- */}
        {localStorage.getItem('adminToken') ? (
          <Route path="/admin" element={<AdminLayout onLogout={handleLogout} />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="leads" element={<AdminLeads />} />
            <Route path="approved-leads" element={<ApprovedLeads />} />
            <Route path="careers" element={<AdminCareers jobs={jobs} setJobs={setJobs} />} />
            <Route path="applicants" element={<AdminApplicants />} />
            <Route path="media" element={<AdminMediaManager />} />
            <Route path="team" element={<AdminTeam />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        ) : (
          <Route path="/admin/*" element={<Navigate to="/admin-login" replace />} />
        )}

        {/* --- 4. PORTAL CRM ROUTES (/portal/*) --- */}
        <Route path="/portal">
          {/* Public Portal Route (Login) */}
          <Route
            index
            element={
              !auth.isAuthenticated ? (
                <LoginPage onLoginSuccess={handleLogin} />
              ) : (
                <Navigate to="/portal/dashboard" replace />
              )
            }
          />

          {/* Protected Portal Routes */}
          <Route element={<RequireAuth isAuthenticated={auth.isAuthenticated} />}>
            <Route element={<Layout user={auth.user} onLogout={handleLogout} onUpdateUser={(u) => setAuth({ isAuthenticated: true, user: u })} />}>
              <Route path="dashboard" element={<Dashboard user={auth.user} />} />
              <Route path="overseas-pipeline" element={<OverseasPipeline user={auth.user} />} />
              <Route path="profile" element={<Profile user={auth.user} onUpdateUser={(u) => setAuth({ isAuthenticated: true, user: u })} />} />
              <Route path="domain/:slug" element={<DomainResolver user={auth.user} />} />
              <Route path="domain/:slug/lead/:leadId" element={<LeadDetailsResolver user={auth.user} />} />
              <Route path="live-feed-calendar" element={<LiveFeedCalendar user={auth.user} />} />
              <Route path="country-details" element={<CountryDetails user={auth.user} />} />

              {/* BGI Group Restricted Route */}
              <Route element={<RequireStaffWithMultipleDomains user={auth.user} />}>
                <Route path="bgi/:view" element={<BGILeads user={auth.user} />} />
              </Route>

              {/* Admin/SuperAdmin Restricted Routes */}
              <Route element={<RequireTier user={auth.user} allowedTiers={['ADMIN', 'SUPER_ADMIN']} />}>
                <Route path="live-feed" element={<LiveFeedManager user={auth.user} />} />
                <Route path="user-management" element={<UserManagement user={auth.user} />} />
                <Route path="media" element={<MediaManagement user={auth.user} />} />
              </Route>

              {/* SuperAdmin ONLY Routes */}
              <Route element={<RequireTier user={auth.user} allowedTiers={['SUPER_ADMIN']} />}>
                <Route path="staff-management" element={<StaffManagement user={auth.user} />} />
                <Route path="master" element={<MasterManagement user={auth.user} />} />
                <Route path="efficiency" element={<UserEfficiency user={auth.user} />} />
                <Route path="deleted-enquiries" element={<DeletedLeads user={auth.user} />} />
                <Route path="location-tracking" element={<UserLocationTracking user={auth.user} />} />
              </Route>



              {/* Catch-all WITHIN portal layout */}
              <Route path="*" element={<Navigate to="/portal/dashboard" replace />} />
            </Route>
          </Route>
        </Route>

        {/* Global 404 Catch-all */}
        <Route path="*" element={<Navigate to="/portal" replace />} />
      </Routes>
    </Router>
    </QueryClientProvider>
  );
}