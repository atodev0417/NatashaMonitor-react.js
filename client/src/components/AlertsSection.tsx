/**
 * Componente AlertsSection
 * Seção de alertas com ícones, títulos e descrições
 */

import type { Alert } from '@/types';

interface AlertsSectionProps {
  alerts: Alert[];
  title?: string;
}

const alertStyles = {
  negative: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: 'text-red-600',
    iconBg: 'bg-red-100',
  },
  positive: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    icon: 'text-green-600',
    iconBg: 'bg-green-100',
  },
  update: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: 'text-blue-600',
    iconBg: 'bg-blue-100',
  },
};

export default function AlertsSection({
  alerts,
  title = 'ALERTAS',
}: AlertsSectionProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-6">
        {title}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {alerts.map((alert) => {
          const style = alertStyles[alert.type];
          return (
            <div
              key={alert.id}
              className={`${style.bg} border ${style.border} rounded-lg p-4 flex gap-3`}
            >
              <div
                className={`flex-shrink-0 w-10 h-10 rounded flex items-center justify-center text-xl font-bold ${style.iconBg} ${style.icon}`}
              >
                {alert.icon}
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-gray-900">
                  {alert.title}
                </h4>
                <p className="text-xs text-gray-600 mt-1">
                  {alert.description}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {alert.timestamp}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
