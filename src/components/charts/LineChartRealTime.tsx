import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useDashboardStore } from '../../store/dashboardStore';

/**
 * Gráfica de Línea — Tiempo Real.
 * Muestra la evolución de vatios generados del nodo seleccionado en los últimos 5 minutos.
 * Se actualiza automáticamente cuando el store de Zustand recibe nuevas métricas via Socket.io.
 * CERO polling — 100% reactivo.
 */
export function LineChartRealTime() {
  const metricasRecientes = useDashboardStore((s) => s.metricasRecientes);
  const nodoSeleccionado = useDashboardStore((s) => s.nodoSeleccionado);

  const data = metricasRecientes.map((m) => ({
    time: new Date(m.timestamp).toLocaleTimeString('es-GT', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    vatios: Number(m.vatios_generados),
    voltaje: Number(m.voltaje),
  }));

  if (!nodoSeleccionado) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 bg-gray-800 rounded-xl">
        <p className="text-sm">Selecciona un nodo para ver su actividad en tiempo real</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
        <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
        Potencia en Tiempo Real — Últimos 5 min
      </h2>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-gray-400">
          <p className="text-sm">Esperando datos del nodo...</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="time"
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis
              yAxisId="vatios"
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              unit=" W"
            />
            <YAxis
              yAxisId="voltaje"
              orientation="right"
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              unit=" V"
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
              labelStyle={{ color: '#F9FAFB' }}
            />
            <Legend wrapperStyle={{ color: '#D1D5DB' }} />
            <Line
              yAxisId="vatios"
              type="monotone"
              dataKey="vatios"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
              name="Vatios (W)"
              isAnimationActive={false}
            />
            <Line
              yAxisId="voltaje"
              type="monotone"
              dataKey="voltaje"
              stroke="#60A5FA"
              strokeWidth={2}
              dot={false}
              name="Voltaje (V)"
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
