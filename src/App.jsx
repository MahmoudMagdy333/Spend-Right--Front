import "./index.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import AIInsightsChat from "./components/AIInsightsChat.jsx";

import Home from "./pages/Home";
import Contact from "./pages/Contact";
import Login from "./pages/LoginPage/LoginPage.jsx";
import ForgotPassword from "./pages/LoginPage/ForgotPasswordPage.jsx";
import ResetPassword from "./pages/LoginPage/ResetPasswordPage.jsx";
import Register from "./pages/RegisterPage/RegisterPage.jsx";
import ForgotPasswordSuccess from "./components/login/ForgotPasswordSuccess.jsx";
import Pricing from "./pages/Payment/Pricing.jsx";
import FloatingToggleBox from "./components/FloatingToggleBox";

import PaymentSuccessPage from "./pages/Payment/PaymentSuccessPage.jsx";

import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import About from "./pages/About.jsx";
import Profile from "./pages/Profile.jsx";
import { useAppContext } from "./contexts/useAppContext.jsx";
import { AIInsightsProvider, useAIInsights } from "./contexts/AIInsightsContext.jsx";
import Checkout from "./pages/Checkout.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import Receipts from "./pages/receipts.jsx";
import Dashboard from "./pages/dashboard.jsx";
import SubscriptionSuccess from "./pages/Payment/SubscriptionSuccess.jsx";
import SubscriptionCancel from "./pages/Payment/SubscriptionCancel.jsx";
import AdminDashboard from "./pages/admindashboard.jsx";
import BusinessDashboard from "./pages/businessdashboard.jsx";
import Export from "./pages/Export.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import NotFoundPage from "./pages/NotFoundPage";

const Layout = ({ children }) => {
  const location = useLocation();
  const { theme } = useAppContext();
  const { insightsRef } = useAIInsights();

  const hideLayoutPages = [
    "/login",
    "/Login",
    "/Register",
    "/ForgotPassword",
    "/ForgotPasswordSuccess",
  ];
  const hideLayout =
    hideLayoutPages.includes(location.pathname) ||
    location.pathname.toLowerCase().startsWith("/reset-password");

  return (
    <>
      {!hideLayout && <Navbar />}
      <FloatingToggleBox />
      <AIInsightsChat ref={insightsRef} />
      <main className={`${theme === "dark" ? "bg-dark-gray" : ""}`}>
        {children}
        {!hideLayout && <Footer />}
      </main>
    </>
  );
};

function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.dir = i18n.language === "ar" ? "rtl" : "ltr";
  }, [i18n.language]);

  return (
    <Router>
      <AIInsightsProvider>
        <Layout>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/about" element={<About />} />
            <Route
              path="/ForgotPasswordSuccess"
              element={<ForgotPasswordSuccess />}
            />
            <Route path="/Pricing" element={<Pricing />} />
            <Route path="/PaymentSuccessPage" element={<PaymentSuccessPage />} />
            <Route path="/forgotPassword" element={<ForgotPassword />} />
            <Route path="/ForgotPassword" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/Checkout" element={<Checkout />} />
            <Route path="/receipts" element={<Receipts />} />
            <Route path="/receipts/:receiptId" element={<Receipts />} />
            <Route path="/dashboard" element={
              <ProtectedRoute allowedRoles={['user', 'consumer']}>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/export" element={<Export />} />
            <Route path="/subscription/success" element={<SubscriptionSuccess />} />
            <Route path="/subscription/cancel" element={<SubscriptionCancel />} />

            {/* ✅ مسار داشبورد الأدمن */}
            <Route path="/admindashboard" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            {/* ✅ مسار داشبورد الأعمال */}
            <Route path="/businessdashboard" element={
              <ProtectedRoute allowedRoles={['business']}>
                <BusinessDashboard />
              </ProtectedRoute>
            } />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </AIInsightsProvider>
    </Router>
  );
}

export default App;
