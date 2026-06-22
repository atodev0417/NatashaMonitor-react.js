/**
 * Componente NewsTable
 * Tabela de últimas notícias com filtro de sentimento integrado
 */

import { useState } from 'react';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import type { News } from '@/types';
import SentimentFilter, { type SentimentFilterValue } from './SentimentFilter';

interface NewsTableProps {
  news: News[];
  title?: string;
  onVerTodas?: () => void;
}

const sentimentColors = {
  positiva: { bg: 'bg-green-100', text: 'text-green-700', label: 'Positiva' },
  neutra:   { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Neutra' },
  negativa: { bg: 'bg-red-100', text: 'text-red-700', label: 'Negativa' },
};

export default function NewsTable({ news, title = 'ÚLTIMAS NOTÍCIAS', onVerTodas }: NewsTableProps) {
  const [filter, setFilter] = useState<SentimentFilterValue>('all');

  const filtered = filter === 'all' ? news : news.filter((n) => n.sentiment === filter);

  const counts = {
    all:      news.length,
    positiva: news.filter((n) => n.sentiment === 'positiva').length,
    neutra:   news.filter((n) => n.sentiment === 'neutra').length,
    negativa: news.filter((n) => n.sentiment === 'negativa').length,
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">{title}</h3>
        <SentimentFilter value={filter} onChange={setFilter} counts={counts} />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <Newspaper size={36} className="mx-auto text-gray-200 mb-3" />
          <p className="text-sm text-gray-400">
            Nenhuma notícia{filter !== 'all' ? ` ${sentimentColors[filter as keyof typeof sentimentColors]?.label.toLowerCase()}` : ''} encontrada.
          </p>
          {filter !== 'all' && (
            <button
              onClick={() => setFilter('all')}
              className="mt-2 text-xs text-blue-600 hover:underline"
            >
              Limpar filtro
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile: cards */}
          <div className="md:hidden divide-y divide-gray-100 -mx-4 md:mx-0">
            {filtered.map((item) => {
              const colors = sentimentColors[item.sentiment] ?? sentimentColors.neutra;
              return (
                <article key={item.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-gray-900 line-clamp-2">{item.title}</p>
                  {item.summary && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.summary}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-[10px] text-gray-500 font-medium">{item.source}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${colors.bg} ${colors.text}`}>
                      {colors.label}
                    </span>
                    <span className="text-[10px] text-gray-400">{item.date} {item.time}</span>
                  </div>
                  {item.url && item.url !== '#' && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-xs text-blue-600 font-semibold"
                    >
                      {item.actions} <ArrowUpRight size={12} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-xs">Data/Hora</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-xs">Fonte</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-xs">Classificação</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-xs">Título</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-xs">Resumo</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-xs">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, index) => {
                const colors = sentimentColors[item.sentiment] ?? sentimentColors.neutra;
                return (
                  <tr
                    key={item.id}
                    className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                      index === filtered.length - 1 ? 'border-b-0' : ''
                    }`}
                  >
                    <td className="py-4 px-4 text-gray-600 whitespace-nowrap text-xs">
                      {item.date} {item.time}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{item.sourceLogo || '📰'}</span>
                        <span className="font-semibold text-gray-900 text-xs">{item.source}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-block px-3 py-1 rounded font-semibold text-xs ${colors.bg} ${colors.text}`}>
                        {colors.label}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-900 font-medium max-w-xs text-xs">{item.title}</td>
                    <td className="py-4 px-4 text-gray-600 max-w-xs text-xs truncate">{item.summary}</td>
                    <td className="py-4 px-4">
                      {item.url && item.url !== '#' ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold text-xs hover:underline"
                        >
                          {item.actions} <ArrowUpRight size={12} />
                        </a>
                      ) : (
                        <button className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold text-xs hover:underline">
                          {item.actions} <ArrowUpRight size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </>
      )}

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-xs text-gray-400">
          Exibindo {filtered.length} de {news.length} notícia(s)
        </p>
        <button
          onClick={onVerTodas}
          className="text-blue-600 hover:text-blue-700 font-semibold text-sm hover:underline"
        >
          Ver todas as notícias →
        </button>
      </div>
    </div>
  );
}
