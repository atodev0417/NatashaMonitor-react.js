/**
 * Componente LineChart
 * Gráfico de linha para evolução das menções (Positivas, Neutras, Negativas)
 * Usa Recharts para visualização — dados reais do banco, agrupados por período.
 */

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { TimeSeriesPoint } from '@/types';

interface LineChartProps {
  data: TimeSeriesPoint[];
  title?: string;
  selectedPeriod?: 24 | 48 | 72;
  onPeriodChange?: (hours: 24 | 48 | 72) => void;
}

export default function EvolutionLineChart({
  data,
  title = 'EVOLUÇÃO DAS MENÇÕES',
  selectedPeriod = 24,
  onPeriodChange,
}: LineChartProps) {
  const isEmpty = data.length === 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
          {title}
        </h3>
        <div className="flex gap-2">
          {([24, 48, 72] as const).map((h) => (
            <button
              key={h}
              onClick={() => onPeriodChange?.(h)}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                selectedPeriod === h
                  ? 'bg-blue-900 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {h}h
            </button>
          ))}
        </div>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center h-[280px] text-gray-400">
          <span className="text-4xl mb-3">📊</span>
          <p className="text-sm font-medium">Sem dados para o período selecionado</p>
          <p className="text-xs mt-1">As notícias coletadas aparecerão aqui automaticamente</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="time"
              stroke="#9ca3af"
              style={{ fontSize: '12px' }}
            />
            <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
              }}
              formatter={(value) => value}
              labelStyle={{ color: '#1f2937' }}
            />
            <Legend
              wrapperStyle={{ paddingTop: '20px' }}
              iconType="line"
            />
            <Line
              type="monotone"
              dataKey="positivas"
              stroke="#16a34a"
              strokeWidth={3}
              dot={{ fill: '#16a34a', r: 5 }}
              activeDot={{ r: 7 }}
              name="Positivas"
              isAnimationActive={true}
            />
            <Line
              type="monotone"
              dataKey="neutras"
              stroke="#eab308"
              strokeWidth={3}
              dot={{ fill: '#eab308', r: 5 }}
              activeDot={{ r: 7 }}
              name="Neutras"
              isAnimationActive={true}
            />
            <Line
              type="monotone"
              dataKey="negativas"
              stroke="#dc2626"
              strokeWidth={3}
              dot={{ fill: '#dc2626', r: 5 }}
              activeDot={{ r: 7 }}
              name="Negativas"
              isAnimationActive={true}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
