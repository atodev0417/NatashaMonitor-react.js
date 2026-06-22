/**
 * Componente DonutChart
 * Gráfico em donut para distribuição de sentimentos (24h)
 */

import {
  PieChart,
  Pie,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { SentimentDistribution } from '@/types';

interface DonutChartProps {
  data: SentimentDistribution;
  title?: string;
}

export default function DonutChart({
  data,
  title = 'DISTRIBUIÇÃO DAS MENÇÕES (24h)',
}: DonutChartProps) {
  const safeTotal = data.total > 0 ? data.total : 1; // evita divisão por zero
  const chartData = [
    { name: 'Positivas', value: data.positivas, percentage: ((data.positivas / safeTotal) * 100).toFixed(1) },
    { name: 'Neutras', value: data.neutras, percentage: ((data.neutras / safeTotal) * 100).toFixed(1) },
    { name: 'Negativas', value: data.negativas, percentage: ((data.negativas / safeTotal) * 100).toFixed(1) },
  ];

  const COLORS = ['#16a34a', '#eab308', '#dc2626'];

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-6">
        {title}
      </h3>

      <div className="flex gap-8">
        {/* Chart */}
        <div className="flex-1">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                isAnimationActive={true}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => {
                  if (name === 'value') return value;
                  return value;
                }}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend with percentages */}
        <div className="flex flex-col justify-center gap-4 min-w-max">
          {chartData.map((item, index) => (
            <div key={item.name} className="flex items-start gap-3">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0 mt-1"
                style={{ backgroundColor: COLORS[index] }}
              />
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {item.name}
                </p>
                <p className="text-xs text-gray-600">
                  {item.value} ({item.percentage}%)
                </p>
              </div>
            </div>
          ))}
          <div className="border-t border-gray-200 pt-3 mt-2">
            <p className="text-sm font-semibold text-gray-900">
              Total
            </p>
            <p className="text-xs text-gray-600">
              {data.total} (100%)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
