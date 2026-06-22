/**
 * Página de Notícias 72h
 * Lista todas as notícias coletadas nas últimas 72 horas com filtro de sentimento
 */

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Sidebar from "@/components/Sidebar";
import SentimentFilter, { type SentimentFilterValue } from "@/components/SentimentFilter";
import { Newspaper, ExternalLink, RefreshCw, Plus } from "lucide-react";
import { useLocation } from "wouter";

const SENTIMENT_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  positiva:  { label: "Positiva",  color: "text-green-700",  bg: "bg-green-100"  },
  neutra:    { label: "Neutra",    color: "text-yellow-700", bg: "bg-yellow-100" },
  negativa:  { label: "Negativa",  color: "text-red-700",    bg: "bg-red-100"    },
};

export default function News72h() {
  const [, navigate] = useLocation();
  const [filter, setFilter] = useState<SentimentFilterValue>("all");

  const { data: news72h = [], isLoading, refetch } = trpc.news.list.useQuery(
    { hours: 72, limit: 1000 },
    { refetchInterval: 2 * 60 * 1000 }
  );
  const filtered = filter === "all" ? news72h : news72h.filter((n) => n.sentiment === filter);

  const counts = {
    all:      news72h.length,
    positiva: news72h.filter((n) => n.sentiment === "positiva").length,
    neutra:   news72h.filter((n) => n.sentiment === "neutra").length,
    negativa: news72h.filter((n) => n.sentiment === "negativa").length,
  };

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="noticias72h" />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Notícias — Últimas 72h</h1>
            <p className="text-sm text-gray-500">
              {news72h.length} notícia(s) coletadas nas últimas 72 horas
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition-colors px-3 py-2 rounded-lg hover:bg-blue-50"
            >
              <RefreshCw size={15} />
              Atualizar
            </button>
            <button
              onClick={() => navigate("/noticias/adicionar")}
              className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors px-4 py-2 rounded-lg font-medium"
            >
              <Plus size={15} />
              Adicionar
            </button>
          </div>
        </div>

        <main className="flex-1 overflow-y-auto p-8">
          {/* Filtros */}
          <div className="mb-6">
            <SentimentFilter value={filter} onChange={setFilter} counts={counts} />
          </div>

          {/* Tabela */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            {isLoading ? (
              <div className="p-12 text-center text-gray-500">
                <RefreshCw size={24} className="mx-auto mb-3 text-gray-300 animate-spin" />
                Carregando notícias...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <Newspaper size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">Nenhuma notícia encontrada nas últimas 72h.</p>
                <button
                  onClick={() => navigate("/noticias/adicionar")}
                  className="mt-4 text-sm text-blue-600 hover:underline"
                >
                  Adicionar notícia manualmente
                </button>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Data/Hora</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Fonte</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Classificação</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Título</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Resumo</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((n) => {
                    const s = SENTIMENT_LABELS[n.sentiment] ?? SENTIMENT_LABELS.neutra;
                    return (
                      <tr key={n.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                          {formatDate(n.publishedAt)}
                        </td>
                        <td className="px-4 py-4 font-semibold text-gray-800 text-xs">
                          {n.portalName}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.color}`}>
                            {s.label}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-gray-900 max-w-xs">
                          <p className="line-clamp-2">{n.title}</p>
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
                              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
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
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
