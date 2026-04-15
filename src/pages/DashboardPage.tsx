import { useEffect, useCallback, useState, useRef } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { LineChartRealTime } from '../components/charts/LineChartRealTime';
import { BarChartHistorico } from '../components/charts/BarChartHistorico';
import { DonutChartEstado } from '../components/charts/DonutChartEstado';
import { LogTable } from '../components/tables/LogTable';
import { useDashboardStore } from '../store/dashboardStore';
import { useSocket } from '../hooks/useSocket';
import apiClient from '../services/api';
import type { LogFilters, Nodo } from '../types';

/**
 * Página principal del Dashboard.
 * Orquesta:
 * 1. Carga inicial de datos via Axios (con interceptor JWT).
 * 2. Conexión de Socket.io (con token en handshake).
 * 3. Reactividad automática de las gráficas via Zustand.
 */
export function DashboardPage() {
  const { getAccessTokenSilently, user, logout } = useAuth0();
  const {
    nodos, setNodos,
    nodoSeleccionado, setNodoSeleccionado,
    setMetricasRecientes,
    setLogs, setIsLoadingLogs,
    setGeneracionAgregada,
    setEstadoNodos,
    alertasCriticas,
    isLoadingNodos, setIsLoadingNodos,
  } = useDashboardStore();

  // Obtener token para Socket.io (se pasa al hook como string)
  // El hook useSocket se re-inicializa si el token cambia
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    getAccessTokenSilently({
      authorizationParams: { audience: import.meta.env.VITE_AUTH0_AUDIENCE },
    })
      .then(setAccessToken)
      .catch(console.error);
  }, [getAccessTokenSilently]);

  // Inicializar Socket.io con el token — el hook maneja toda la lógica
  useSocket(accessToken);

  // Carga inicial de Nodos — solo después de que el token esté listo
  useEffect(() => {
    if (!accessToken) return;
    const loadNodos = async () => {
      setIsLoadingNodos(true);
      try {
        const res = await apiClient.get<{ data: Nodo[] }>('/api/nodos');
        setNodos(res.data.data);
        if (res.data.data.length > 0) {
          setNodoSeleccionado(res.data.data[0].id);
        }
      } catch (err) {
        console.error('[Dashboard] Error cargando nodos:', err);
      } finally {
        setIsLoadingNodos(false);
      }
    };
    loadNodos();
  }, [accessToken, setNodos, setNodoSeleccionado, setIsLoadingNodos]);

  // Carga de métricas recientes al cambiar el nodo seleccionado
  useEffect(() => {
    if (!nodoSeleccionado) return;
    const loadMetricas = async () => {
      try {
        const res = await apiClient.get(`/api/metricas/recientes/${nodoSeleccionado}`);
        setMetricasRecientes(res.data.data);
      } catch (err) {
        console.error('[Dashboard] Error cargando métricas recientes:', err);
      }
    };
    loadMetricas();
  }, [nodoSeleccionado, setMetricasRecientes]);

  // useRef para controlar que la carga inicial de gráficas estáticas
  // ocurra solo UNA vez — sin causar re-renders ni re-ejecuciones del effect
  const staticChartsLoadedRef = useRef(false);

  // Carga de datos para gráficas estáticas (barras y dona)
  // REGLA: Solo después de que el token esté disponible en el interceptor.
  useEffect(() => {
    if (!accessToken || staticChartsLoadedRef.current) return;
    staticChartsLoadedRef.current = true; // Marcar como cargado (sin re-render)

    const loadStaticCharts = async () => {
      try {
        const [barRes, donaRes] = await Promise.all([
          apiClient.get('/api/metricas/agregada?agrupacion=day'),
          apiClient.get('/api/metricas/estado-nodos'),
        ]);
        setGeneracionAgregada(barRes.data.data);
        setEstadoNodos(donaRes.data.data);
      } catch (err) {
        console.error('[Dashboard] Error cargando gráficas estáticas:', err);
      }
    };
    loadStaticCharts();

    // Polling cada 30s para mantener el estado de nodos actualizado
    const interval = setInterval(async () => {
      try {
        const donaRes = await apiClient.get('/api/metricas/estado-nodos');
        setEstadoNodos(donaRes.data.data);
      } catch (err) {
        // Silencioso — no resetear el estado si falla el polling
        console.warn('[Dashboard] Polling estado-nodos falló:', err);
      }
    }, 30_000);

    return () => clearInterval(interval);
  }, [accessToken, setGeneracionAgregada, setEstadoNodos]);

  // Handler de filtros para la tabla de logs
  const handleFilterChange = useCallback(async (filters: LogFilters) => {
    setIsLoadingLogs(true);
    try {
      const params = new URLSearchParams();
      if (filters.nodo_id) params.append('nodo_id', filters.nodo_id);
      if (filters.ubicacion) params.append('ubicacion', filters.ubicacion);
      if (filters.criticidad) params.append('criticidad', filters.criticidad);
      if (filters.rango) params.append('rango', filters.rango);
      params.append('limit', '100');

      const res = await apiClient.get(`/api/metricas?${params.toString()}`);
      setLogs(res.data.data);
    } catch (err) {
      console.error('[Dashboard] Error filtrando logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  }, [setLogs, setIsLoadingLogs]);

  // Cargar logs iniciales — solo cuando el token esté listo
  useEffect(() => {
    if (!accessToken) return;
    handleFilterChange({ nodo_id: '', ubicacion: '', criticidad: '', rango: '' });
  }, [accessToken, handleFilterChange]);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">☀️</span>
          <div>
            <h1 className="text-lg font-bold text-white">IoT Energy Dashboard</h1>
            <p className="text-xs text-gray-400">Monitoreo Solar en Tiempo Real</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {/* Alertas críticas badge */}
          {alertasCriticas.length > 0 && (
            <div className="flex items-center gap-2 bg-red-500/20 border border-red-500/40 rounded-lg px-3 py-1">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              <span className="text-red-300 text-sm font-medium">
                {alertasCriticas.length} alerta{alertasCriticas.length > 1 ? 's' : ''} crítica{alertasCriticas.length > 1 ? 's' : ''}
              </span>
            </div>
          )}
          <span className="text-gray-400 text-sm">{user?.email}</span>
          <button
            onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
            className="bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm px-3 py-1.5 rounded-lg transition-colors"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="p-6 space-y-6">
        {/* Selector de Nodo */}
        <div className="flex items-center gap-4">
          <label className="text-gray-400 text-sm font-medium">Nodo activo:</label>
          {isLoadingNodos ? (
            <div className="h-9 w-48 bg-gray-700 rounded-lg animate-pulse"></div>
          ) : (
            <select
              value={nodoSeleccionado ?? ''}
              onChange={(e) => setNodoSeleccionado(e.target.value || null)}
              className="bg-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500"
            >
              <option value="">— Todos los nodos —</option>
              {nodos.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.nombre} ({n.ubicacion})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Gráficas — fila superior */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <LineChartRealTime />
          </div>
          <div>
            <DonutChartEstado />
          </div>
        </div>

        {/* Gráfica de barras */}
        <BarChartHistorico />

        {/* Panel de alertas críticas */}
        {alertasCriticas.length > 0 && (
          <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4">
            <h3 className="text-red-300 font-semibold mb-3 flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              Alertas Críticas Recientes
            </h3>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {alertasCriticas.map((alerta, i) => (
                <div key={i} className="flex items-start gap-3 text-sm bg-red-900/30 rounded-lg p-3">
                  <span className="text-red-400 font-mono text-xs shrink-0">
                    {new Date(alerta.timestamp).toLocaleTimeString('es-GT')}
                  </span>
                  <span className="text-red-200">{alerta.mensaje}</span>
                  <span className="text-red-400 font-mono text-xs ml-auto shrink-0">
                    HTTP {alerta.status_code}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabla de logs */}
        <LogTable onFilterChange={handleFilterChange} />
      </main>
    </div>
  );
}

