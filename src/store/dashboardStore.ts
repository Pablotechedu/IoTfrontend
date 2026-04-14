import { create } from 'zustand';
import type {
  MetricaLog,
  GeneracionAgregada,
  EstadoNodos,
  Nodo,
  AlertaCriticaPayload,
} from '../types';

/**
 * Store Global del Dashboard — Zustand.
 * REGLA ARQUITECTÓNICA: Redux está PROHIBIDO. Zustand es el único gestor de estado global.
 * Los componentes se suscriben únicamente a los slices que necesitan,
 * evitando re-renders innecesarios (performance óptimo).
 *
 * El estado se actualiza reactivamente desde dos fuentes:
 * 1. Respuestas HTTP (carga inicial de datos).
 * 2. Eventos de Socket.io (nueva_metrica, alerta_critica) — sin recargar la página.
 */

const MAX_METRICAS_RECIENTES = 50; // Límite para la gráfica de línea (últimos 5 min)
const MAX_ALERTAS = 20; // Últimas alertas críticas visibles

interface DashboardState {
  // Nodos
  nodos: Nodo[];
  nodoSeleccionado: string | null;

  // Métricas en tiempo real (gráfica de línea)
  metricasRecientes: MetricaLog[];

  // Logs históricos (tabla de logs)
  logs: MetricaLog[];

  // Generación agregada (gráfica de barras)
  generacionAgregada: GeneracionAgregada[];

  // Estado de nodos (gráfica de dona)
  estadoNodos: EstadoNodos;

  // Alertas críticas (toast / panel)
  alertasCriticas: AlertaCriticaPayload[];

  // Loading states
  isLoadingNodos: boolean;
  isLoadingLogs: boolean;

  // Actions
  setNodos: (nodos: Nodo[]) => void;
  setNodoSeleccionado: (id: string | null) => void;
  setMetricasRecientes: (metricas: MetricaLog[]) => void;
  addMetricaReciente: (metrica: MetricaLog) => void;
  setLogs: (logs: MetricaLog[]) => void;
  setGeneracionAgregada: (data: GeneracionAgregada[]) => void;
  setEstadoNodos: (estado: EstadoNodos) => void;
  addAlertaCritica: (alerta: AlertaCriticaPayload) => void;
  setIsLoadingNodos: (v: boolean) => void;
  setIsLoadingLogs: (v: boolean) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  nodos: [],
  nodoSeleccionado: null,
  metricasRecientes: [],
  logs: [],
  generacionAgregada: [],
  estadoNodos: { online: 0, offline: 0, alerta: 0 },
  alertasCriticas: [],
  isLoadingNodos: false,
  isLoadingLogs: false,

  setNodos: (nodos) => set({ nodos }),

  setNodoSeleccionado: (id) =>
    set({ nodoSeleccionado: id, metricasRecientes: [] }),

  setMetricasRecientes: (metricas) => set({ metricasRecientes: metricas }),

  /**
   * Añade una nueva métrica al principio del array de recientes.
   * Solo se añade si corresponde al nodo actualmente seleccionado.
   * Limita el array a MAX_METRICAS_RECIENTES para evitar memory leaks.
   */
  addMetricaReciente: (metrica) =>
    set((state) => {
      if (state.nodoSeleccionado && metrica.nodo_id !== state.nodoSeleccionado) {
        return state;
      }
      const updated = [...state.metricasRecientes, metrica].slice(-MAX_METRICAS_RECIENTES);
      return { metricasRecientes: updated };
    }),

  setLogs: (logs) => set({ logs }),

  setGeneracionAgregada: (data) => set({ generacionAgregada: data }),

  setEstadoNodos: (estado) => set({ estadoNodos: estado }),

  /**
   * Añade una alerta crítica al stack visible.
   * Limita a MAX_ALERTAS para no saturar la UI.
   */
  addAlertaCritica: (alerta) =>
    set((state) => ({
      alertasCriticas: [alerta, ...state.alertasCriticas].slice(0, MAX_ALERTAS),
    })),

  setIsLoadingNodos: (v) => set({ isLoadingNodos: v }),
  setIsLoadingLogs: (v) => set({ isLoadingLogs: v }),
}));
