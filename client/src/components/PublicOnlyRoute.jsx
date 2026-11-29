import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

// Login/register pages: logged-in users are bounced to the dashboard.
export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner fullPage label="Loading..." />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
