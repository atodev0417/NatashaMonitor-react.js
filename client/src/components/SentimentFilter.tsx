/**
 * Componente SentimentFilter
 * Filtro visual de sentimento com botões coloridos, contadores e indicador ativo
 */

import { Filter } from 'lucide-react';

export type SentimentFilterValue = 'all' | 'positiva' | 'neutra' | 'negativa';

interface SentimentFilterProps {
  value: SentimentFilterValue;
  onChange: (v: SentimentFilterValue) => void;
  counts: {
    all: number;
    positiva: number;
    neutra: number;
    negativa: number;
  };
  showLabel?: boolean;
}

const OPTIONS: {
  key: SentimentFilterValue;
  label: string;
  emoji: string;
  active: string;
  inactive: string;
  dot: string;
}[] = [
  {
    key: 'all',
    label: 'Todas',
    emoji: '📋',
    active: 'bg-gray-800 text-white shadow-md',
    inactive: 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50',
    dot: 'bg-gray-500',
  },
  {
    key: 'positiva',
    label: 'Positivas',
    emoji: '😊',
    active: 'bg-green-600 text-white shadow-md',
    inactive: 'bg-white border border-green-200 text-green-700 hover:bg-green-50',
    dot: 'bg-green-500',
  },
  {
    key: 'neutra',
    label: 'Neutras',
    emoji: '😐',
    active: 'bg-yellow-500 text-white shadow-md',
    inactive: 'bg-white border border-yellow-200 text-yellow-700 hover:bg-yellow-50',
    dot: 'bg-yellow-400',
  },
  {
    key: 'negativa',
    label: 'Negativas',
    emoji: '😢',
    active: 'bg-red-600 text-white shadow-md',
    inactive: 'bg-white border border-red-200 text-red-700 hover:bg-red-50',
    dot: 'bg-red-500',
  },
];

export default function SentimentFilter({
  value,
  onChange,
  counts,
  showLabel = true,
}: SentimentFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {showLabel && (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide mr-1">
          <Filter size={13} />
          Filtrar:
        </span>
      )}
      {OPTIONS.map((opt) => {
        const isActive = value === opt.key;
        return (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className={`
              flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold
              transition-all duration-150 select-none
              ${isActive ? opt.active : opt.inactive}
            `}
          >
            {/* Dot indicator */}
            {opt.key !== 'all' && (
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-white opacity-80' : opt.dot}`} />
            )}
            <span>{opt.label}</span>
            <span
              className={`
                text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[22px] text-center
                ${isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}
              `}
            >
              {counts[opt.key]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
