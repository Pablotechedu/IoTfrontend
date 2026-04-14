import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useDashboardStore } from '../../store/dashboardStore';
import type { LogFilters, Criticidad } from '../../types';

interface LogTableProps {
  onFilterChange: (filters: LogFilters) => void;
}

const criticidadBadge: Record<Criticidad, string> = {
  info: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  warning: 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
  error: 'bg-red-500/20 text-red-300 border border-red-500/30',
};

const statusColor: Record<number, string> = {};

function getStatusColor(code: number): string {
  if (code === 200) return 'text-green-400';
  if (code === 400) return 'text-yellow-400';
  return 'text-red-400';
}

/**
 * Tabla de Logs Avanzada.
 * REGLA ARQUITECTÓNICA:
 * - Los filtros se manejan con Formik + Yup (no useState manual para formularios).
 * - La tabla muestra datos del store de Zustand (reactiva, sin polling).
 * - Al cambiar un filtro, se llama a onFilterChange que el padre usa para hacer fetch.
 */
export function LogTable({ onFilterChange }: LogTableProps) {
  const logs = useDashboardStore((s) => s.logs);
  const isLoading = useDashboardStore((s) => s.isLoadingLogs);

  const validationSchema = Yup.object({
    nodo_id: Yup.string(),
    ubicacion: Yup.string(),
    criticidad: Yup.string().oneOf(['', 'info', 'warning', 'error']),
    rango: Yup.string().oneOf(['', 'hoy', 'ayer', 'ultimo_mes']),
  });

  const formik = useFormik<LogFilters>({
    initialValues: {
      nodo_id: '',
      ubicacion: '',
      criticidad: '',
      rango: '',
    },
    validationSchema,
    onSubmit: (values) => {
      onFilterChange(values);
    },
  });

  const handleReset = () => {
    formik.resetForm();
    onFilterChange({ nodo_id: '', ubicacion: '', criticidad: '', rango: '' });
  };

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h2 className="text-white font-semibold mb-4">📋 Historial de Logs</h2>

      {/* Filtros — Formik + Yup */}
      <form onSubmit={formik.handleSubmit} className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {/* Buscador por Nodo ID */}
        <div>
          <input
            id="nodo_id"
            name="nodo_id"
            type="text"
            placeholder="Buscar por Nodo ID..."
            value={formik.values.nodo_id}
            onChange={formik.handleChange}
            className="w-full bg-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500 placeholder-gray-500"
          />
        </div>

        {/* Buscador por Ubicación */}
        <div>
          <input
            id="ubicacion"
            name="ubicacion"
            type="text"
            placeholder="Buscar por ubicación..."
            value={formik.values.ubicacion}
            onChange={formik.handleChange}
            className="w-full bg-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500 placeholder-gray-500"
          />
        </div>

        {/* Filtro de Criticidad */}
        <div>
          <select
            id="criticidad"
            name="criticidad"
            value={formik.values.criticidad}
            onChange={formik.handleChange}
            className="w-full bg-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500"
          >
            <option value="">Todas las criticidades</option>
            <option value="info">ℹ️ Info</option>
            <option value="warning">⚠️ Warning</option>
            <option value="error">🔴 Error</option>
          </select>
        </div>

        {/* Filtro de Rango de Fechas */}
        <div>
          <select
            id="rango"
            name="rango"
            value={formik.values.rango}
            onChange={formik.handleChange}
            className="w-full bg-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500"
          >
            <option value="">Todos los rangos</option>
            <option value="hoy">📅 Hoy</option>
            <option value="ayer">📅 Ayer</option>
            <option value="ultimo_mes">📅 Último Mes</option>
          </select>
        </div>

        {/* Botones */}
        <div className="col-span-2 md:col-span-4 flex gap-2">
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            🔍 Filtrar
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="bg-gray-600 hover:bg-gray-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            ✕ Limpiar
          </button>
        </div>
      </form>

      {/* Tabla */}
      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-32 text-gray-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-gray-400">
            <p className="text-sm">Sin registros para los filtros seleccionados</p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-gray-400 font-medium py-2 pr-4">Timestamp</th>
                <th className="text-gray-400 font-medium py-2 pr-4">Nodo ID</th>
                <th className="text-gray-400 font-medium py-2 pr-4">Vatios</th>
                <th className="text-gray-400 font-medium py-2 pr-4">Voltaje</th>
                <th className="text-gray-400 font-medium py-2 pr-4">Status</th>
                <th className="text-gray-400 font-medium py-2 pr-4">Criticidad</th>
                <th className="text-gray-400 font-medium py-2">Mensaje</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-gray-700/50 hover:bg-gray-700/30 transition-colors"
                >
                  <td className="text-gray-300 py-2 pr-4 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('es-GT')}
                  </td>
                  <td className="text-gray-400 py-2 pr-4 font-mono text-xs">
                    {log.nodo_id.substring(0, 12)}...
                  </td>
                  <td className="text-emerald-400 py-2 pr-4 font-mono">
                    {Number(log.vatios_generados).toFixed(1)} W
                  </td>
                  <td className="text-blue-400 py-2 pr-4 font-mono">
                    {Number(log.voltaje).toFixed(1)} V
                  </td>
                  <td className={`py-2 pr-4 font-mono font-bold ${getStatusColor(log.status_code)}`}>
                    {log.status_code}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${criticidadBadge[log.criticidad]}`}>
                      {log.criticidad.toUpperCase()}
                    </span>
                  </td>
                  <td className="text-gray-400 py-2 text-xs max-w-xs truncate" title={log.mensaje}>
                    {log.mensaje}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// Silenciar warning de variable no usada
void statusColor;
