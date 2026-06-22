/**
 * NewsMobile — Página de notícias otimizada para mobile (24h / 48h / 72h)
 * Reutilizável via prop `hours`
 */
import { useState } from 'react';
import { ExternalLink, Search, Filter } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import MobileLayout from '@/components/MobileLayout';

interface NewsMobileProps {
  hours: 24 | 48 | 72;
}

const SENTIMENTS = [
  { value: 'all',      label: 'Todos' },
  { value: 'positive', label: 'Positivas' },
  { value: 'neutral',  label: 'Neutras' },
  { value: 'negative', label: 'Negativas' },
];

const sentimentBadge = (s: string | null) => {
  if (s === 'positive') return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 font-semibold whitespace-nowrap">Positiva</span>;
  if (s === 'negative') return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold whitespace-nowrap">Negativa</span>;
  return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-yellow-100 text-yellow-700 font-semibold whitespace-nowrap">Neutra</span>;
};

export default function NewsMobile({ hours }: NewsMobileProps) {
  const [search, setSearch]         = useState('');
  const [sentiment, setSentiment]   = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const { data: news = [], isLoading } = trpc.news.list.useQuery(
    { hours, limit: 200 },
    { refetchInterval: 2 * 60 * 1000 }
  );

  const filtered = news.filter((n: any) => {
    const matchSearch = !search || n.title?.toLowerCase().includes(search.toLowerCase());
    const matchSentiment = sentiment === 'all' || n.sentiment === sentiment;
    return matchSearch && matchSentiment;
  });

  const title = `Notícias ${hours}h`;

  return (
    <MobileLayout title={title}>
      <div className="px-4 py-4 space-y-3">

        {/* Cabeçalho */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">{title}</h1>
            <p className="text-xs text-gray-500">
              {isLoading ? 'Carregando...' : `${filtered.length} notícia${filtered.length !== 1 ? 's' : ''} encontrada${filtered.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`p-2 rounded-lg transition-colors ${showFilters ? 'bg-blue-900 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            <Filter size={16} />
          </button>
        </div>

        {/* Busca */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar notícia..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filtro de sentimento */}
        {showFilters && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {SENTIMENTS.map((s) => (
              <button
                key={s.value}
                onClick={() => setSentiment(s.value)}
                className={`flex-shrink-0 px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                  sentiment === s.value
                    ? 'bg-blue-900 text-white'
                    : 'bg-white border border-gray-200 text-gray-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {/* Lista de notícias */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse">
                <div className="h-3 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <span className="text-4xl mb-3">📰</span>
            <p className="text-sm font-medium">Nenhuma notícia encontrada</p>
            <p className="text-xs mt-1">Tente ajustar os filtros ou aguarde a próxima coleta</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((n: any) => (
              <div key={n.id} className="bg-white rounded-xl border border-gray-100 p-4">
                <div className="flex gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">{n.title}</p>
                    {n.summary && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">{n.summary}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="text-[10px] text-gray-400 font-medium">{n.portal}</span>
                      <span className="text-gray-200">•</span>
                      {sentimentBadge(n.sentiment)}
                      {n.publishedAt && (
                        <>
                          <span className="text-gray-200">•</span>
                          <span className="text-[10px] text-gray-400">
                            {new Date(n.publishedAt).toLocaleString('pt-BR', {
                              day: '2-digit', month: '2-digit',
                              hour: '2-digit', minute: '2-digit',
                              timeZone: 'America/Cuiaba',
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {n.url && n.url !== '#' && (
                    <a
                      href={n.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-shrink-0 p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </MobileLayout>
  );
}
