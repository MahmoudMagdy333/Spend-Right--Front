import { Navigate } from 'react-router-dom';
import { authService } from '../services/auth.service';

/**
 * ProtectedRoute - Wrapper component for role-based route protection
 * @param {React.ReactNode} children - The component to render if authorized
 * @param {string[]} allowedRoles - Array of roles that can access this route
 */
export function ProtectedRoute({ children, allowedRoles = [] }) {
  const user = authService.getStoredUser();
  const token = localStorage.getItem('token');

  // Not authenticated - redirect to login
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Check if user's role is in the allowed roles
  const userRole = user.role?.toLowerCase() || 'user';
  const hasAccess = allowedRoles.length === 0 || 
    allowedRoles.some(role => role.toLowerCase() === userRole);

  // Not authorized - redirect to their appropriate dashboard
  if (!hasAccess) {
    // Redirect based on user role
    if (userRole === 'admin') {
      return <Navigate to="/admindashboard" replace />;
    } else if (userRole === 'business') {
      return <Navigate to="/businessdashboard" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
  }

  // Authorized - render the protected component
  return children;
}
