import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import LoginFormSection from "../../components/login/LoginFormSection.jsx";
import FeaturesSidebar from "../../components/login/FeaturesSidebar.jsx";

const LoginPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Check if Google OAuth callback with token
    const token = searchParams.get('token');
    const user = searchParams.get('user');
    const error = searchParams.get('error');

    if (error) {
      const details = searchParams.get('details');
      alert(`Login Error: ${error}${details ? `\n${details}` : ''}`);
      // Clean URL
      navigate('/login', { replace: true });
      return;
    }

    if (token && user) {
      // Save token and user to localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', decodeURIComponent(user));
      
      console.log('Google OAuth successful, redirecting to dashboard');
      
      // Redirect to dashboard
      navigate('/dashboard', { replace: true });
    }
  }, [searchParams, navigate]);
  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans">
      <div
        className="w-full md:w-1/2 flex flex-col items-center justify-start 
                   p-8 md:p-12 lg:p-5 shadow-2xl md:shadow-none relative
                   "
        style={{
          background: "var(--bg-main)",
          color: "var(--text-main)",
        }}
      >
        
        <LoginFormSection />
      </div>

      <div
        className="w-full md:w-1/2 flex items-center justify-center 
                   p-8 md:p-12 lg:p-5 shadow-2xl"
        style={{
          background: "var(--login-right-gradient)",
          color: "var(--text-main)",
        }}
      >
        <FeaturesSidebar />
      </div>
    </div>
  );
};

export default LoginPage;
