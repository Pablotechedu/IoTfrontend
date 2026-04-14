/**
 * Tipos compartidos del Frontend — espejo de las entidades del Backend.
 * Mantener sincronizados manualmente o via generación de código (openapi-typescript).
 */

export type Criticidad = 'info' | 'warning' | 'error';

export interface Nodo {
  id: string;
  nombre: string;
  ubicacion: string;
  version_fw: string;
}

export interface MetricaLog {
  id: number;
  timestamp: string; // ISO string desde la API
  nodo_id: string;
  vatios_generados: number;
  voltaje: number;
  status_code: number;
  criticidad: Criticidad;
  mensaje: string;
}

export interface GeneracionAgregada {
  periodo: string;
  total_vatios: number;
}

export interface EstadoNodos {
  online: number;
  offline: number;
  alerta: number;
}

// Payload del evento "alerta_critica" de Socket.io
export interface AlertaCriticaPayload {
  nodo_id: string;
  status_code: number;
  criticidad: Criticidad;
  mensaje: string;
  timestamp: string;
}

// Filtros para la tabla de logs
export interface LogFilters {
  nodo_id: string;
  ubicacion: string;
  criticidad: Criticidad | '';
  rango: 'hoy' | 'ayer' | 'ultimo_mes' | '';
}
