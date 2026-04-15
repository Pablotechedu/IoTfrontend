import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useDashboardStore } from '../store/dashboardStore';
import type { MetricaLog, AlertaCriticaPayload } from '../types';
import apiClient from '../services/api';

/**
 * Hook personalizado para gestionar la conexión de Socket.io.
 *
 * REGLA ARQUITECTÓNICA:
 * - El token JWT se envía en el handshake (auth.token) para pasar la validación del backend.
 * - Los eventos de socket actualizan el store de Zustand directamente,
 *   lo que provoca re-renders reactivos SÓLO en los componentes suscritos a esos slices.
 * - No hay setState en componentes para datos de sockets — todo pasa por Zustand.
 * - La conexión se cierra limpiamente en el cleanup del useEffect (evita memory leaks).
 *
 * FIX CRÍTICO: El evento 'alerta_critica' NO debe resetear estadoNodos a {0,0,0}.
 * En su lugar, hace un fetch al endpoint para obtener el estado REAL actualizado.
 * Resetear a cero antes de tener la respuesta causaba el "parpadeo" del DonutChart.
 */
export function useSocket(accessToken: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const { addMetricaReciente, addAlertaCritica, setEstadoNodos } = useDashboardStore();

  useEffect(() => {
    if (!accessToken) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

    // Conectar con el token JWT en el handshake
    const socket = io(socketUrl, {
      auth: { token: accessToken },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket.io] Conectado al servidor:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.error('[Socket.io] Error de conexión (¿token inválido?):', err.message);
    });

    /**
     * Evento: "nueva_metrica"
     * Emitido por el backend DESPUÉS de persistir en BD.
     * Actualiza la gráfica de línea en tiempo real sin recargar la página.
     */
    socket.on('nueva_metrica', (metrica: MetricaLog) => {
      addMetricaReciente(metrica);
    });

    /**
     * Evento: "alerta_critica"
     * Emitido cuando status_code >= 400 o criticidad es 'error'.
     * Muestra notificación visual en el dashboard.
     *
     * IMPORTANTE: Se hace fetch del estado actualizado SIN resetear a {0,0,0}.
     * Resetear antes del fetch causaba que el DonutChart desapareciera.
     * El estado previo se mantiene hasta que llegue la respuesta actualizada.
     */
    socket.on('alerta_critica', (alerta: AlertaCriticaPayload) => {
      addAlertaCritica(alerta);
      // Refrescar estado de nodos desde el backend (sin reset destructivo)
      apiClient
        .get('/api/metricas/estado-nodos')
        .then((res) => setEstadoNodos(res.data.data))
        .catch(() => {
          // Si falla el fetch, el estado previo se mantiene intacto
          console.warn('[Socket] No se pudo refrescar estado-nodos tras alerta crítica');
        });
    });

    socket.on('disconnect', (reason) => {
      console.warn('[Socket.io] Desconectado:', reason);
    });

    // Cleanup: desconectar el socket al desmontar o cambiar el token
    return () => {
      socket.disconnect();
      socketRef.current = null;
      console.log('[Socket.io] Conexión cerrada (cleanup)');
    };
  }, [accessToken, addMetricaReciente, addAlertaCritica, setEstadoNodos]);

  return socketRef.current;
}
