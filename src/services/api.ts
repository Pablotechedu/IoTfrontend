import axios from 'axios';

/**
 * Cliente Axios configurado con interceptores.
 * REGLA ARQUITECTÓNICA: El token JWT de Auth0 se inyecta automáticamente
 * en CADA petición a través del interceptor de request.
 * Los componentes nunca manejan tokens manualmente.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Función para registrar el interceptor con el token de Auth0.
 * Se llama desde App.tsx después de que Auth0 haya cargado el token.
 * Retorna una función de limpieza (eject) para desregistrar el interceptor.
 */
export function setupAxiosInterceptors(getAccessToken: () => Promise<string>): () => void {
  const interceptorId = apiClient.interceptors.request.use(async (config) => {
    try {
      const token = await getAccessToken();
      config.headers.Authorization = `Bearer ${token}`;
    } catch {
      // Si no hay token, la petición se envía sin Authorization
      // El backend responderá con 401 y el componente manejará el error
    }
    return config;
  });

  // Interceptor de respuesta para logging de errores
  const responseInterceptorId = apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        console.warn('[API] Token expirado o inválido — redirigir a login');
      }
      return Promise.reject(error);
    }
  );

  // Retorna función de limpieza
  return () => {
    apiClient.interceptors.request.eject(interceptorId);
    apiClient.interceptors.response.eject(responseInterceptorId);
  };
}

export default apiClient;
