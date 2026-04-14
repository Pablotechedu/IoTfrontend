import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useDashboardStore } from '../../store/dashboardStore';

/**
 * Gráfica de Barras — Histórica.
 * Muestra la generación total de vatios agrupada por día o mes.
 * Los datos provienen de la agregación en PostgreSQL (SUM + DATE_TRUNC).
 */
export function BarChartHistorico() {
  const generacionAgregada = useDashboardStore((s) => s.generacionAgregada);

  const data = [...generacionAgregada].reverse().map((item) => ({
    periodo: item.periodo,
    total: Math.round(item.total_vatios),
  }));

  const COLORS = ['#10B981', '#34D399', '#6EE7B7', '#A7F3D0', '#D1FAE5'];

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h2 className="text-white font-semibold mb-4">
        📊 Generación Histórica
      </h2>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-gray-400">
          <p className="text-sm">Sin datos históricos disponibles</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="periodo"
              tick={{ fill: '#9CA3AF', fontSize: 10 }}
              angle={-35}
              textAnchor="end"
            />
            <YAxis
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              unit=" W"
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
              labelStyle={{ color: '#F9FAFB' }}
              formatter={(value) => [`${Number(value ?? 0).toLocaleString()} W`, 'Total generado']}
            />
            <Bar dataKey="total" radius={[4, 4, 0, 0]}>
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
