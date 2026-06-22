/**
 * Lista de notícias responsiva — cards no mobile, tabela no desktop.
 */
import { ExternalLink, Newspaper } from "lucide-react";

const SENTIMENT_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  positiva: { label: "Positiva", color: "text-green-700", bg: "bg-green-100" },
  neutra: { label: "Neutra", color: "text-yellow-700", bg: "bg-yellow-100" },
  negativa: { label: "Negativa", color: "text-red-700", bg: "bg-red-100" },
};

export interface NewsFeedItem {
  id: number;
  portalName: string;
  title: string;
  summary?: string | null;
  sentiment: string;
  url?: string | null;
  publishedAt: Date | string;
}

interface NewsFeedListProps {
  items: NewsFeedItem[];
  isLoading?: boolean;
  loadingLabel?: string;
  emptyMessage?: string;
}

function formatDate(d: Date | string) {
  return new Date(d).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NewsFeedList({
  items,
  isLoading,
  loadingLabel = "Carregando notícias...",
  emptyMessage = "Nenhuma notícia encontrada.",
}: NewsFeedListProps) {
  if (isLoading) {
    return (
      <div className="p-8 md:p-12 text-center text-gray-500 text-sm">{loadingLabel}</div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="p-8 md:p-12 text-center">
        <Newspaper size={40} className="mx-auto text-gray-300 mb-3" />
        <p className="text-gray-500 text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile: cards */}
      <div className="md:hidden divide-y divide-gray-100">
        {items.map((n) => {
          const s = SENTIMENT_LABELS[n.sentiment] ?? SENTIMENT_LABELS.neutra;
          return (
            <article key={n.id} className="p-4">
              <div className="flex gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">
                    {n.title}
                  </p>
                  {n.summary && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{n.summary}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-[10px] text-gray-400 font-medium">{n.portalName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.color}`}>
                      {s.label}
                    </span>
                    <span className="text-[10px] text-gray-400">{formatDate(n.publishedAt)}</span>
                  </div>
                </div>
                {n.url && (
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-shrink-0 p-2 text-blue-600 hover:bg-blue-50 rounded-lg self-start"
                    aria-label="Abrir matéria"
                  >
                    <ExternalLink size={16} />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Data/Hora
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">
                Portal
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">
                Classificação
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">
                Título
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">
                Resumo
              </th>
              <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.map((n) => {
              const s = SENTIMENT_LABELS[n.sentiment] ?? SENTIMENT_LABELS.neutra;
              return (
                <tr key={n.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                    {formatDate(n.publishedAt)}
                  </td>
                  <td className="px-4 py-4 font-semibold text-gray-800 text-xs whitespace-nowrap">
                    {n.portalName}
                  </td>
                  <td className="px-4 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.color}`}>
                      {s.label}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-gray-900 max-w-xs">
                    <p className="line-clamp-2 text-xs">{n.title}</p>
                  </td>
                  <td className="px-4 py-4 text-gray-500 text-xs max-w-xs">
                    <p className="line-clamp-2">{n.summary ?? "—"}</p>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {n.url ? (
                      <a
                        href={n.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline font-medium"
                      >
                        Ver matéria <ExternalLink size={11} />
                      </a>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
