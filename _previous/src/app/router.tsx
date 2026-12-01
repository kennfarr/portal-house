import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { registerInternalNavigate } from '@/services/navigation';
import { Experience } from './Experience';
import { StaticDestinations } from '@/components/UI/StaticDestinations';

/** Lets the (non-React) scene director navigate to allow-listed internal routes. */
function RouterBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    registerInternalNavigate((path) => navigate(path));
    return () => registerInternalNavigate(null);
  }, [navigate]);
  return <Outlet />;
}

// Keep routes in sync with INTERNAL_ROUTE_ALLOWLIST in config/portals.ts.
export const router = createBrowserRouter([
  {
    element: <RouterBridge />,
    children: [
      { path: '/', element: <Experience /> },
      { path: '/destinations', element: <StaticDestinations reason="route" /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
