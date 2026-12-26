import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

/** Pages for platform admins; everyone else goes to the start page. The API checks this too. */
export function PlatformRoute() {
    const { user } = useAuth();
    return user?.isPlatformAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
