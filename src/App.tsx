import { useEffect } from 'react';
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import { DashboardPage } from './pages/DashboardPage';
import { setupAxiosInterceptors } from './services/api';

/**
 * AppContent — componente interno que vive DENTRO del Auth0Provider.
 * Desde aquí podemos usar useAuth0() para registrar el interceptor de Axios
 * con el getter de token y mostrar el estado de autenticación.
 */
function AppContent() {
  const { isLoading, isAuthenticated, loginWithRedirect, getAccessTokenSilently } = useAuth0();

  // Registrar interceptor de Axios con el getter de token
  // El interceptor inyecta el Bearer token en cada request automáticamente
  useEffect(() => {
    const cleanup = setupAxiosInterceptors(() =>
      getAccessTokenSilently({
        authorizationParams: {
          audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        },
      })
    );
    return cleanup;
  }, [getAccessTokenSilently]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-400 mx-auto mb-4"></div>
          <p className="text-gray-400 text-sm">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <div className="text-6xl mb-6">☀️</div>
          <h1 className="text-3xl font-bold text-white mb-2">IoT Energy Dashboard</h1>
          <p className="text-gray-400 mb-8">
            Monitoreo de energía solar en tiempo real. Inicia sesión para acceder al dashboard.
          </p>
          <button
            onClick={() => loginWithRedirect()}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-3 rounded-xl transition-colors text-lg"
          >
            Iniciar sesión con Auth0
          </button>
        </div>
      </div>
    );
  }

  return <DashboardPage />;
}

/**
 * App — componente raíz.
 * Configura Auth0Provider con las variables de entorno.
 * Auth0Provider debe envolver TODA la aplicación para que useAuth0() funcione en cualquier nivel.
 */
export default function App() {
  return (
    <Auth0Provider
      domain={import.meta.env.VITE_AUTH0_DOMAIN}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
      authorizationParams={{
        redirect_uri: import.meta.env.VITE_AUTH0_REDIRECT_URI || window.location.origin,
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
      }}
    >
      <AppContent />
    </Auth0Provider>
  );
}
