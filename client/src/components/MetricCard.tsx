/**
 * Componente MetricCard
 * Card para exibir métricas de sentimento com ícone grande, valor e gráfico de área
 */

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import type { MetricData } from '@/types';

interface MetricCardProps {
  title: string;
  data: MetricData;
  icon: string;
  color: 'green' | 'yellow' | 'red' | 'blue';
  showChart?: boolean;
}

const colorClasses = {
  green: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-700',
    badge: 'bg-green-100 text-green-700',
    icon: 'text-green-600',
    chart: '#16a34a',
  },
  yellow: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-700',
    badge: 'bg-yellow-100 text-yellow-700',
    icon: 'text-yellow-600',
    chart: '#eab308',
  },
  red: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-700',
    badge: 'bg-red-100 text-red-700',
    icon: 'text-red-600',
    chart: '#dc2626',
  },
  blue: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
    badge: 'bg-blue-100 text-blue-700',
    icon: 'text-blue-600',
    chart: '#3b82f6',
  },
};

const chartData = [
  { value: 20 },
  { value: 25 },
  { value: 30 },
  { value: 34 },
];

export default function MetricCard({
  title,
  data,
  icon,
  color,
  showChart = true,
}: MetricCardProps) {
  const colors = colorClasses[color];
  const isPositive = data.trend === 'up';
  const isNegative = data.trend === 'down';

  return (
    <div
      className={`${colors.bg} border ${colors.border} rounded-lg p-6 hover:shadow-lg transition-shadow`}
    >
      {/* Header with Icon */}
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          {title}
        </h3>
        <span className="text-4xl">{icon}</span>
      </div>

      {/* Metric Value */}
      <div className="mb-4">
        <p className="text-5xl font-bold text-gray-900">{data.value}</p>
        <p className="text-xs text-gray-600 mt-2">{data.label}</p>
      </div>

      {/* Percentage Change */}
      <div className="flex items-center gap-2 mb-4">
        <div
          className={`flex items-center gap-1 px-3 py-1 rounded-full ${colors.badge}`}
        >
          {isPositive && <TrendingUp size={14} />}
          {isNegative && <TrendingDown size={14} />}
          {data.trend === 'stable' && <Minus size={14} />}
          <span className="text-sm font-semibold">
            {isPositive ? '+' : isNegative ? '-' : ''}
            {Math.abs(data.percentageChange)}%
          </span>
        </div>
      </div>

      {/* Area Chart */}
      {showChart && (
        <div className="h-16 -mx-6 -mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.chart} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors.chart} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={colors.chart}
                strokeWidth={2}
                fill={`url(#gradient-${color})`}
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
