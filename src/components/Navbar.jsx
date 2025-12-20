import {
  AppBar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import MenuIcon from "@mui/icons-material/Menu";
import { useEffect, useState, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../contexts/useAppContext";
import NotificationsIcon from "@mui/icons-material/Notifications";
import NotificationsMenu from "./NotificationsMenu";
import NotificationsModal from "./NotificationsModal";
import { LayoutDashboard } from "lucide-react";
import { authService } from "../services/auth.service";
import { notificationService } from "../services/notification.service";

// Helper function to get dashboard path based on user role
const getDashboardPath = (user) => {
  if (!user) return "/dashboard";
  switch (user.role) {
    case "admin":
      return "/admindashboard";
    case "business":
      return "/businessdashboard";
    default:
      return "/dashboard";
  }
};

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsList, setNotificationsList] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showAccountPrompt, setShowAccountPrompt] = useState(false);
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { theme } = useAppContext();
  const location = useLocation();

  const isArabic = i18n.language === "ar";

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleNotficicationToggle = () => {
    setNotificationsList(!notificationsList);
  };

  // Refresh user from API to ensure we use the latest role from MongoDB
  const refreshUser = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await authService.getCurrentUser();
      const apiUser = response?.data?.user || response?.user;
      if (apiUser) {
        localStorage.setItem("user", JSON.stringify(apiUser));
        setUser(apiUser);
      }
    } catch (err) {
      console.error("Failed to refresh user role:", err);
      const storedUser = authService.getStoredUser();
      if (storedUser) setUser(storedUser);
    }
  };

  const loadUnreadCount = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    
    try {
      const response = await notificationService.getUnreadCount();
      console.log('📊 Unread count response:', response);
      // Backend returns: { status: "success", data: { unreadCount: count } }
      const count = response.data?.unreadCount || 0;
      console.log('📊 Setting badge count to:', count);
      setUnreadCount(count);
    } catch (err) {
      console.error('❌ Failed to load unread count:', err);
    }
  };

  useEffect(() => {
    setNotificationsList(false);
  }, [location.pathname]);

  useEffect(() => {
    const storedUser = authService.getStoredUser();
    setUser(storedUser);
    refreshUser();
    loadUnreadCount();
    
    // Poll for new notifications every 3 seconds for real-time updates
    const interval = setInterval(() => {
      loadUnreadCount();
    }, 3000); // Check every 3 seconds
    
    return () => clearInterval(interval);
  }, [location.pathname]);

  // Refresh count when notification menu opens
  useEffect(() => {
    if (notificationsList) {
      loadUnreadCount();
    }
  }, [notificationsList]);

  const isAuthenticated = Boolean(localStorage.getItem("token"));

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (e) {
      // ignore
    }
    setUser(null);
    setShowAccountPrompt(false);
    navigate("/login");
  };

  const handleSwitchAccount = async () => {
    try {
      await authService.logout();
    } catch (e) {
      // ignore
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setShowAccountPrompt(false);
    navigate("/login", { replace: true, state: { reason: "switch-account" } });
  };

  const navItems = [
    { name: t("nav_home"), path: "/" },
    { name: t("nav_about"), path: "/about" },
    { name: t("nav_receipts"), path: "/receipts" },
    { name: t("nav_pricing"), path: "/pricing" },
    { name: t("nav_contact"), path: "/contact" },
  ];

  const drawer = (
    <Box
      onClick={handleDrawerToggle}
      className={`w-64 h-full flex flex-col p-6 ${
        theme === "dark" ? "bg-dark-gray text-white" : "bg-white text-black"
      }`}
    >
      <div className="flex justify-between items-center mb-6">
        <div className="logo-wrapper flex align-items-center gap-2">
          <Link to="/" className="flex items-center gap-2">
            {/* Dark-mode logo: change color by editing the filter below or replace with a dark SVG (public/Logo-dark.svg) and set its gradient stops to #5c33f1 */}
            <img
              src="/Logo.png"
              alt="Spend Right"
              className="w-8 h-8 object-contain"
              style={
                theme === 'dark'
                  ? {
                      background: 'var(--feature-card-bg)',

                      WebkitMaskImage: 'url(/Logo.png)',
                      WebkitMaskRepeat: 'no-repeat',
                      WebkitMaskSize: 'contain',
                      WebkitMaskPosition: 'center',

                      maskImage: 'url(/Logo.png)',
                      maskRepeat: 'no-repeat',
                      maskSize: 'contain',
                      maskPosition: 'center',
                    }
                  : {}
              }
            />
            <Typography
              variant="p"
              className="font-semibold tracking-[-1px] text-[1.5em]"
            >
              Spend <span className="logo-span">Right</span>
            </Typography>
          </Link>
        </div>

        <IconButton onClick={handleDrawerToggle}>
          <CloseIcon sx={{ color: theme === "light" ? "black" : "white" }} />
        </IconButton>
      </div>
      <List>
        {navItems.map((item) => (
          <ListItem key={item.name} className="hover:text-indigo-400">
            <Link to={item.path}>
              <ListItemText primary={item.name} />
            </Link>
          </ListItem>
        ))}

        <div className="flex items-center mt-[1em]">
          {!isAuthenticated ? (
            <Link
              to="/login"
              className="login-btn text-white text-[1em] font-semibold py-[.4em] px-[1.7em] rounded-[7px] cursor-pointer"
            >
              {t("login_btn")}
            </Link>
          ) : (
            <button
              onClick={() => setShowAccountPrompt(true)}
              className="login-btn text-white text-[1em] font-semibold py-[.4em] px-[1.7em] rounded-[7px] cursor-pointer"
            >
              {user?.name || t("account") || "Account"}
            </button>
          )}
          <ListItem className="hover:text-indigo-400">
            <Link to={getDashboardPath(user)} className="flex items-center gap-2">
              <LayoutDashboard className="w-6 h-6 text-purple-500" />
              <ListItemText />
            </Link>
          </ListItem>{" "}
        </div>
      </List>
    </Box>
  );

  return (
    <Box
      className={`fixed w-full z-50 py-[1em]  ${
        theme === "dark" ? "bg-dark-gray" : "bg-white"
      }`}
    >
      <AppBar position="" color="" elevation={0} className="">
        <Toolbar className="flex justify-between ">
          <div className="logo-wrapper flex align-items-center gap-2">
            <Link to={'/'} className="flex items-center gap-2">
              {/* Dark-mode logo: change color by editing the filter below or replace with a dark SVG (public/Logo-dark.svg) and set its gradient stops to #5c33f1 */}
              <img
                src="/Logo.png"
                alt="Spend Right logo"
                className="w-8 h-8 object-contain"
                style={
                  theme === 'dark'
                    ? {
                        background: 'var(--feature-card-bg)',

                        WebkitMaskImage: 'url(/Logo.png)',
                        WebkitMaskRepeat: 'no-repeat',
                        WebkitMaskSize: 'contain',
                        WebkitMaskPosition: 'center',

                        maskImage: 'url(/Logo.png)',
                        maskRepeat: 'no-repeat',
                        maskSize: 'contain',
                        maskPosition: 'center',
                      }
                    : {}
                }
              />
              <Typography
                variant="p"
                className="font-semibold tracking-[-1px] text-[1.5em]"
              >
                <span className={`${theme === "dark" ? "text-white" : ""}`}>
                  Spend
                </span>{" "}
                <span className="logo-span">Right</span>
              </Typography>
            </Link>
          </div>

          <Box className="hidden lg:flex space-x-6 gap-6">
            {navItems.map((item) => (
              <Typography
                key={item.name}
                variant="p"
                sx={{
                  textTransform: "capitalize",
                  fontSize: "1.1em",
                  fontWeight: "semibold",
                }}
                className="cursor-pointer"
              >
                <Link
                  to={item.path}
                  className={`
      hover:text-indigo-400
      ${
        location.pathname === item.path
          ? "text-indigo-500 font-semibold"
          : theme === "dark"
          ? "text-light-gray"
          : "text-gray-700"
      }
    `}
                >
                  {item.name}
                </Link>
              </Typography>
            ))}
          </Box>

          <div className="hidden md:flex items-center gap-[.5em]">
            {!isAuthenticated ? (
              <Link
                to="/login"
                className="login-btn md:hidden lg:flex text-white text-[1em] font-semibold py-[.4em] px-[1.7em] rounded-[7px] cursor-pointer"
              >
                {t("login_btn")}
              </Link>
            ) : (
              <button
                onClick={() => setShowAccountPrompt((v) => !v)}
                className="login-btn text-white text-[1em] font-semibold py-[.4em] px-[1.7em] rounded-[7px] cursor-pointer"
              >
                {user?.name || t("account") || "Account"}
              </button>
            )}
            <Link
              to={getDashboardPath(user)}
              className="p-2 rounded-full hover:bg-gray-200 md:hidden lg:flex"
            >
              <LayoutDashboard className="w-6 h-6 text-purple-500" />
            </Link>
            <div
              className="hidden lg:block bg-purple-pastel rounded-full w-[35px] h-[35px] text-center relative cursor-pointer"
              onClick={handleNotficicationToggle}
            >
              <NotificationsIcon
                sx={{ color: "white" }}
                className="mt-[.2em]"
              />
              {unreadCount > 0 && (
                <span className="absolute bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center -top-1 -right-1 animate-pulse">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center gap-[1em]">
            <IconButton
              edge="end"
              color="inherit"
              aria-label="menu"
              onClick={handleDrawerToggle}
              className="lg:hidden "
            >
              <MenuIcon
                className={`lg:hidden ${
                  theme === "light" ? "text-gray-800" : "text-white"
                } `}
              />
            </IconButton>

            <div
              className="bg-purple-pastel rounded-full w-[35px] h-[35px] text-center relative cursor-pointer"
              onClick={handleNotficicationToggle}
            >
              <NotificationsIcon
                sx={{ color: "white" }}
                className="mt-[.2em]"
              />
              {unreadCount > 0 && (
                <span className="absolute bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center -top-1 -right-1 animate-pulse">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
          </div>
        </Toolbar>
      </AppBar>

      {/* Drawer for mobile */}
      <Drawer
        anchor={isArabic ? "left" : "right"}
        open={mobileOpen}
        onClose={handleDrawerToggle}
      >
        {drawer}
      </Drawer>

      {notificationsList && (
        <NotificationsMenu 
          onClose={() => {
            setNotificationsList(false);
            loadUnreadCount(); // Refresh count when menu closes
          }}
          onRefreshCount={loadUnreadCount}
          onOpenAll={() => setShowNotificationsModal(true)}
        />
      )}

      {showNotificationsModal && (
        <NotificationsModal
          isOpen={showNotificationsModal}
          onClose={() => {
            setShowNotificationsModal(false);
            loadUnreadCount();
          }}
          onRefreshCount={loadUnreadCount}
        />
      )}

      {showAccountPrompt && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-60" onClick={() => setShowAccountPrompt(false)}>
          <div
            className="bg-(--bg-card) text-(--text-main) border border-(--border-color) shadow-(--shadow-md) rounded-2xl p-6 w-[320px]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-2">{t("account_actions") || "Account"}</h3>
            <p className="text-sm text-(--text-muted) mb-4">
              {t("account_prompt") || "Would you like to log out or switch to another account?"}
            </p>
            <div className="space-y-3">
              <button
                onClick={handleLogout}
                className="w-full py-2 rounded-lg bg-(--color-primary-purple) text-white font-semibold hover:opacity-90 transition"
              >
                {t("log_out") || "Log Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Box>
  );
};

export default Navbar;