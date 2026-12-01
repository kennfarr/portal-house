import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { registerInternalNavigate } from '@/services/navigation';
import { Experience } from './Experience';
import { StaticDestinations } from '@/ui/StaticDestinations';

/** Lets non-React code (the scene director) navigate to allow-listed internal routes. */
function RouterBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    registerInternalNavigate((path) => navigate(path));
    return () => registerInternalNavigate(null);
  }, [navigate]);
  return <Outlet />;
}

// Keep in sync with INTERNAL_ROUTES in src/config/destinations.ts.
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
