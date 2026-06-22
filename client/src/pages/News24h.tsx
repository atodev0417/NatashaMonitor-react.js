/**
 * Página de Notícias 24h
 * Lista TODAS as notícias coletadas nas últimas 24 horas,
 * com filtro de sentimento e filtro por portal/fonte.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Sidebar from "@/components/Sidebar";
import SentimentFilter, { type SentimentFilterValue } from "@/components/SentimentFilter";
import { Newspaper, ExternalLink, RefreshCw, Plus, Filter } from "lucide-react";
import { useLocation } from "wouter";

const SENTIMENT_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  positiva: { label: "Positiva",  color: "text-green-700",  bg: "bg-green-100"  },
  neutra:   { label: "Neutra",    color: "text-yellow-700", bg: "bg-yellow-100" },
  negativa: { label: "Negativa",  color: "text-red-700",    bg: "bg-red-100"    },
};

export default function News24h() {
  const [, navigate] = useLocation();
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilterValue>("all");
  const [portalFilter, setPortalFilter] = useState<string>("all");

  // Busca diretamente as notícias das últimas 24h no servidor (sem filtro no frontend)
  const { data: news24h = [], isLoading, refetch } = trpc.news.list.useQuery(
    { hours: 24, limit: 1000 },
    { refetchInterval: 2 * 60 * 1000 }
  );

  // Lista de portais únicos presentes nas notícias
  const portals = Array.from(new Set(news24h.map((n) => n.portalName))).sort();

  // Aplicar filtros de sentimento e portal
  const filtered = news24h
    .filter((n) => sentimentFilter === "all" || n.sentiment === sentimentFilter)
    .filter((n) => portalFilter === "all" || n.portalName === portalFilter);

  const counts = {
    all:      news24h.filter((n) => portalFilter === "all" || n.portalName === portalFilter).length,
    positiva: news24h.filter((n) => n.sentiment === "positiva" && (portalFilter === "all" || n.portalName === portalFilter)).length,
    neutra:   news24h.filter((n) => n.sentiment === "neutra"   && (portalFilter === "all" || n.portalName === portalFilter)).length,
    negativa: news24h.filter((n) => n.sentiment === "negativa" && (portalFilter === "all" || n.portalName === portalFilter)).length,
  };

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="noticias24h" />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Notícias — Últimas 24h</h1>
            <p className="text-sm text-gray-500">
              {news24h.length} notícia(s) coletadas nas últimas 24 horas em {portals.length} portal(is)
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
          <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {/* Filtro de sentimento */}
            <SentimentFilter value={sentimentFilter} onChange={setSentimentFilter} counts={counts} />

            {/* Filtro por portal */}
            {portals.length > 0 && (
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-gray-400" />
                <select
                  value={portalFilter}
                  onChange={(e) => setPortalFilter(e.target.value)}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Todos os portais</option>
                  {portals.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            )}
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
                <p className="text-gray-500 text-sm">
                  {news24h.length === 0
                    ? "Nenhuma notícia coletada nas últimas 24h."
                    : "Nenhuma notícia encontrada com os filtros selecionados."}
                </p>
                {(sentimentFilter !== "all" || portalFilter !== "all") && (
                  <button
                    onClick={() => { setSentimentFilter("all"); setPortalFilter("all"); }}
                    className="mt-3 text-sm text-blue-600 hover:underline"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Data/Hora</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Portal</th>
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
            )}
          </div>

          {/* Rodapé com contagem */}
          {filtered.length > 0 && (
            <p className="mt-4 text-xs text-gray-400 text-center">
              Exibindo {filtered.length} de {news24h.length} notícia(s) das últimas 24 horas
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
