import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useDashboardStore } from '../../store/dashboardStore';

/**
 * Gráfica de Dona — Estado de Nodos.
 * Muestra la distribución en tiempo real de nodos: Online, Offline, Alerta.
 * Se actualiza cuando el store de Zustand recibe nuevos datos de estado.
 */
export function DonutChartEstado() {
  const estadoNodos = useDashboardStore((s) => s.estadoNodos);

  const total = estadoNodos.online + estadoNodos.offline + estadoNodos.alerta;

  const data = [
    { name: 'Online', value: estadoNodos.online, color: '#10B981' },
    { name: 'Alerta', value: estadoNodos.alerta, color: '#F59E0B' },
    { name: 'Offline', value: estadoNodos.offline, color: '#EF4444' },
  ].filter((d) => d.value > 0);

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h2 className="text-white font-semibold mb-2">🔌 Estado de Nodos</h2>
      <p className="text-gray-400 text-xs mb-4">Total: {total} nodos monitoreados</p>

      {total === 0 ? (
        <div className="flex items-center justify-center h-52 text-gray-400">
          <p className="text-sm">Sin datos de estado</p>
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                formatter={(value) => [`${value} nodos`, '']}
              />
              <Legend
                formatter={(value, entry) => (
                  <span style={{ color: (entry as { color: string }).color }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Stats rápidas debajo de la dona */}
          <div className="grid grid-cols-3 gap-2 mt-2">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-400">{estadoNodos.online}</p>
              <p className="text-xs text-gray-400">Online</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-400">{estadoNodos.alerta}</p>
              <p className="text-xs text-gray-400">Alerta</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-400">{estadoNodos.offline}</p>
              <p className="text-xs text-gray-400">Offline</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
