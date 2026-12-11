import { BrowserRouter, Routes, Route, useLocation, matchPath, Navigate } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";

/* ── Page title map for instant tab refresh on navigation ── */
const PAGE_TITLES = [
  { path: "/", title: "Best Digital Marketing Agency in Nagpur | ScrollFuel" },
  { path: "/about-us/", title: "About ScrollFuel – Digital Marketing Company in Nagpur" },
  { path: "/blog/", title: "Digital Marketing Blog | SEO, PPC & Growth Tips | ScrollFuel" },
  { path: "/blog/:slug/", title: "Blog | ScrollFuel" },
  { path: "/portfolio/", title: "Portfolio | ScrollFuel – Digital Marketing Work & Case Studies" },
  { path: "/career/", title: "Careers | ScrollFuel – Join Nagpur's Top Digital Marketing Agency" },
  { path: "/connect-with-us/", title: "Contact Us | ScrollFuel – Get a Free Digital Marketing Strategy" },
  { path: "/services/", title: "Digital Marketing Services | SEO, Ads, Websites | ScrollFuel" },
  { path: "/services/:slug/", title: "Services | ScrollFuel" },
  { path: "/seo-and-ppc-services/", title: "Professional SEO and PPC Services in Nagpur | ScrollFuel" },
  { path: "/content-marketing-services/", title: "Content Marketing Services in Nagpur | ScrollFuel" },
  { path: "/social-media-marketing-services/", title: "Social Media Marketing Services in Nagpur | ScrollFuel" },
  { path: "/website-development-services/", title: "Website Development Services in Nagpur | ScrollFuel" },
  { path: "/videography-and-photography-services/", title: "Videography and Photography Services in Nagpur | ScrollFuel" },
  { path: "/branding-and-design-services/", title: "Branding and Design Services in Nagpur | ScrollFuel" },
];
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import AdminLayout from "./components/admin/AdminLayout";
import AdminProtectedRoute from "./components/auth/AdminProtectedRoute";
import UserProtectedRoute from "./components/auth/UserProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
/* Lazy-loaded user pages */
const Home = lazy(() => import("./pages/userPage/Home"));
const Blog = lazy(() => import("./pages/userPage/Blog"));
const BlogDetails = lazy(() => import("./pages/userPage/BlogDetails"));
const Contact = lazy(() => import("./pages/userPage/Contact"));
const Portfolio = lazy(() => import("./pages/userPage/Portfolio"));
const Career = lazy(() => import("./pages/userPage/Career"));
const ServicesFixed = lazy(() => import("./pages/userPage/Servicesfixed"));
const ServiceDetails = lazy(() => import("./pages/userPage/ServiceDetails"));
const AboutUs = lazy(() => import("./components/About"));
const AboutUsPage = lazy(() => import("./pages/userPage/AboutUs"));

/* Lazy-loaded individual service pages */
const SeoPpcService = lazy(() => import("./pages/userPage/servicePage/SeoPpcService"));
const ContentMarketing = lazy(() => import("./pages/userPage/servicePage/ContentMarketing"));
const SocialMarketing = lazy(() => import("./pages/userPage/servicePage/SocialMarketing"));
const WebsiteDevelopment = lazy(() => import("./pages/userPage/servicePage/WebsiteDevelopment"));
const VideographyService = lazy(() => import("./pages/userPage/servicePage/VideographyService"));
const BrandingService = lazy(() => import("./pages/userPage/servicePage/BrandingService"));

/* Lazy-loaded user auth & User Panel pages */
const UserSignup = lazy(() => import("./pages/auth/UserSignup"));
const UserLogin = lazy(() => import("./pages/auth/UserLogin"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const UserDashboard = lazy(() => import("./pages/userAccount/UserDashboard"));
const UserProfile = lazy(() => import("./pages/userAccount/UserProfile"));
const AccountSettings = lazy(() => import("./pages/userAccount/AccountSettings"));

/* Lazy-loaded admin pages */
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./components/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminCreateBlog = lazy(() => import("./pages/admin/AdminCreateBlog"));
const AdminBlogs = lazy(() => import("./pages/admin/AdminBlogs"));
const AdminEditBlog = lazy(() => import("./pages/admin/AdminEditBlog"));
const ContactMessage = lazy(() => import("./components/admin/ContactMessage"));
const AdminCarrerPage = lazy(() => import("./components/admin/AdminCarrerPage"));
const AdminJobs = lazy(() => import("./pages/admin/AdminJobs"));

/* Lazy-loaded non-critical layout pieces */
const CustomCursor = lazy(() => import("./components/CustomCursor"));
const AIAssistant = lazy(() => import("./components/AIAssistant"));

/* Full-page loader fallback */
const PageLoader = () => (
  <div className="flex items-center justify-center w-full h-screen bg-white dark:bg-black">
    <div className="w-10 h-10 border-4 border-gray-300 border-t-black dark:border-t-white rounded-full animate-spin" />
  </div>
);

/* Wraps any lazy element in its own Suspense — valid inside <Route element={...}> */
const S = ({ children }) => <Suspense fallback={<PageLoader />}>{children}</Suspense>;

function Layout() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isDesktop = typeof window !== 'undefined' && window.innerWidth > 1024;

  /* Theme initialization */
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // GOOGLE ANALYTICS TRACKING + INSTANT TAB TITLE REFRESH
  useEffect(() => {
    // Instantly update tab title on every navigation
    const match = PAGE_TITLES.find(({ path }) =>
      matchPath({ path, end: true }, location.pathname)
    );
    if (match) document.title = match.title;

    if (window.gtag) {
      window.gtag("event", "page_view", {
        page_path: location.pathname,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  }, [location]);
  return (
    <>
      {!isAdminRoute && <Navbar />}

      <Routes>
        {/* USER ROUTES */}
        <Route path="/" element={<S><Home /></S>} />
        <Route path="/about-us/" element={<S><AboutUsPage /></S>} />
        <Route path="/blog/" element={<S><Blog /></S>} />
        <Route path="/blog/:slug/" element={<S><BlogDetails /></S>} />
        <Route path="/portfolio/" element={<S><Portfolio /></S>} />
        <Route path="/career/" element={<S><Career /></S>} />
        <Route path="/connect-with-us/" element={<S><Contact /></S>} />
        
        {/* SERVICES LISTING PAGE */}
        <Route
          path="/services/"
          element={<S><ServicesFixed /></S>}
        />

        {/* INDIVIDUAL SERVICE PAGES */}
        <Route path="/seo-and-ppc-services/" element={<S><SeoPpcService /></S>} />
        <Route path="/content-marketing-services/" element={<S><ContentMarketing /></S>} />
        <Route path="/social-media-marketing-services/" element={<S><SocialMarketing /></S>} />
        <Route path="/website-development-services/" element={<S><WebsiteDevelopment /></S>} />
        <Route path="/videography-and-photography-services/" element={<S><VideographyService /></S>} />
        <Route path="/branding-and-design-services/" element={<S><BrandingService /></S>} />

        {/* DYNAMIC SERVICE ROUTE — KEEP THIS */}
        <Route
          path="/services/:slug/"
          element={<S><ServiceDetails /></S>}
        />

        {/* USER AUTH ROUTES */}
        <Route path="/signup" element={<S><UserSignup /></S>} />
        <Route path="/login" element={<S><UserLogin /></S>} />
        <Route path="/forgot-password" element={<S><ForgotPassword /></S>} />
        <Route path="/reset-password" element={<S><ResetPassword /></S>} />
        <Route path="/verify-email" element={<S><VerifyEmail /></S>} />

        {/* PROTECTED USER PANEL ROUTES */}
        <Route path="/dashboard" element={<UserProtectedRoute><S><UserDashboard /></S></UserProtectedRoute>} />
        <Route path="/profile" element={<UserProtectedRoute><S><UserProfile /></S></UserProtectedRoute>} />
        <Route path="/account/settings" element={<UserProtectedRoute><S><AccountSettings /></S></UserProtectedRoute>} />

        {/* ADMIN LOGIN (Unlisted route, hidden from public navigation) */}
        <Route path="/admin/login" element={<S><AdminLogin /></S>} />

        {/* STRICTLY PROTECTED ADMIN ROUTES */}
        <Route path="/admin" element={<AdminProtectedRoute><Navigate to="/admin/dashboard" replace /></AdminProtectedRoute>} />
        <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminLayout active="dashboard"><S><AdminDashboard /></S></AdminLayout></AdminProtectedRoute>} />
        <Route path="/admin/users" element={<AdminProtectedRoute><AdminLayout active="users"><S><AdminUsers /></S></AdminLayout></AdminProtectedRoute>} />
        <Route path="/admin/settings" element={<AdminProtectedRoute><AdminLayout active="settings"><S><AdminSettings /></S></AdminLayout></AdminProtectedRoute>} />
        <Route path="/admin/messages" element={<AdminProtectedRoute><AdminLayout active="messages"><S><ContactMessage /></S></AdminLayout></AdminProtectedRoute>} />
        <Route path="/admin/careers" element={<AdminProtectedRoute><AdminLayout active="careers"><S><AdminCarrerPage /></S></AdminLayout></AdminProtectedRoute>} />
        <Route path="/admin/jobs" element={<AdminProtectedRoute><AdminLayout active="jobs"><S><AdminJobs /></S></AdminLayout></AdminProtectedRoute>} />
        <Route path="/admin/blogs" element={<AdminProtectedRoute><S><AdminBlogs /></S></AdminProtectedRoute>} />
        <Route path="/admin/create-blog" element={<AdminProtectedRoute><S><AdminCreateBlog /></S></AdminProtectedRoute>} />
        <Route path="/admin/edit-blog/:id" element={<AdminProtectedRoute><S><AdminEditBlog /></S></AdminProtectedRoute>} />
      </Routes>

      {!isAdminRoute && <Footer />}

      <Suspense fallback={null}>
        {!isAdminRoute && isDesktop && <CustomCursor />}
      </Suspense>

      <Suspense fallback={null}>
        {!isAdminRoute && <AIAssistant />}
      </Suspense>
    </>
  );
}

function App() {
  return (
    <div className="bg-white dark:bg-black text-black dark:text-white min-h-screen transition-colors duration-300">
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <ScrollToTop />
            <Layout />
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </div>
  );
}

export default App;