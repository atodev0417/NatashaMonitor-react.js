/**
 * Página de Notícias 24h
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import NewsFeedList from "@/components/NewsFeedList";
import SentimentFilter, { type SentimentFilterValue } from "@/components/SentimentFilter";
import { Newspaper, RefreshCw, Plus, Filter } from "lucide-react";
import { useLocation } from "wouter";

export default function News24h() {
  const [, navigate] = useLocation();
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilterValue>("all");
  const [portalFilter, setPortalFilter] = useState<string>("all");

  const { data: news24h = [], isLoading, refetch } = trpc.news.list.useQuery(
    { hours: 24, limit: 1000 },
    { refetchInterval: 2 * 60 * 1000 }
  );

  const portals = Array.from(new Set(news24h.map((n) => n.portalName))).sort();

  const filtered = news24h
    .filter((n) => sentimentFilter === "all" || n.sentiment === sentimentFilter)
    .filter((n) => portalFilter === "all" || n.portalName === portalFilter);

  const counts = {
    all: news24h.filter((n) => portalFilter === "all" || n.portalName === portalFilter).length,
    positiva: news24h.filter(
      (n) => n.sentiment === "positiva" && (portalFilter === "all" || n.portalName === portalFilter)
    ).length,
    neutra: news24h.filter(
      (n) => n.sentiment === "neutra" && (portalFilter === "all" || n.portalName === portalFilter)
    ).length,
    negativa: news24h.filter(
      (n) => n.sentiment === "negativa" && (portalFilter === "all" || n.portalName === portalFilter)
    ).length,
  };

  return (
    <AppLayout activeItem="noticias24h" title="Notícias 24h">
      <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-gray-900">Notícias — Últimas 24h</h1>
          <p className="text-sm text-gray-500">
            {news24h.length} notícia(s) em {portals.length} portal(is)
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition-colors px-3 py-2 rounded-lg hover:bg-blue-50"
          >
            <RefreshCw size={15} />
            <span className="hidden sm:inline">Atualizar</span>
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

      <div className="p-4 md:p-8">
        <div className="mb-6 flex flex-col gap-4">
          <SentimentFilter value={sentimentFilter} onChange={setSentimentFilter} counts={counts} />
          {portals.length > 0 && (
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-gray-400 flex-shrink-0" />
              <select
                value={portalFilter}
                onChange={(e) => setPortalFilter(e.target.value)}
                className="flex-1 min-w-0 text-sm border border-gray-200 rounded-lg px-3 py-2 text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Todos os portais</option>
                {portals.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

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
                  onClick={() => {
                    setSentimentFilter("all");
                    setPortalFilter("all");
                  }}
                  className="mt-3 text-sm text-blue-600 hover:underline"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <NewsFeedList items={filtered} />
          )}
        </div>

        {filtered.length > 0 && (
          <p className="mt-4 text-xs text-gray-400 text-center">
            Exibindo {filtered.length} de {news24h.length} notícia(s)
          </p>
        )}
      </div>
    </AppLayout>
  );
}
