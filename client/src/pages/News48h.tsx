/**
 * Página de Notícias 48h
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import NewsFeedList from "@/components/NewsFeedList";
import SentimentFilter, { type SentimentFilterValue } from "@/components/SentimentFilter";
import { Newspaper, RefreshCw, Plus } from "lucide-react";
import { useLocation } from "wouter";

export default function News48h() {
  const [, navigate] = useLocation();
  const [filter, setFilter] = useState<SentimentFilterValue>("all");

  const { data: news48h = [], isLoading, refetch } = trpc.news.list.useQuery(
    { hours: 48, limit: 1000 },
    { refetchInterval: 2 * 60 * 1000 }
  );
  const filtered = filter === "all" ? news48h : news48h.filter((n) => n.sentiment === filter);

  const counts = {
    all: news48h.length,
    positiva: news48h.filter((n) => n.sentiment === "positiva").length,
    neutra: news48h.filter((n) => n.sentiment === "neutra").length,
    negativa: news48h.filter((n) => n.sentiment === "negativa").length,
  };

  return (
    <AppLayout activeItem="noticias48h" title="Notícias 48h">
      <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-gray-900">Notícias — Últimas 48h</h1>
          <p className="text-sm text-gray-500">{news48h.length} notícia(s) coletadas</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 px-3 py-2 rounded-lg hover:bg-blue-50"
          >
            <RefreshCw size={15} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
          <button
            onClick={() => navigate("/noticias/adicionar")}
            className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium"
          >
            <Plus size={15} />
            Adicionar
          </button>
        </div>
      </div>

      <div className="p-4 md:p-8">
        <div className="mb-6">
          <SentimentFilter value={filter} onChange={setFilter} counts={counts} />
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
              <p className="text-gray-500 text-sm">Nenhuma notícia encontrada nas últimas 48h.</p>
              <button
                onClick={() => navigate("/noticias/adicionar")}
                className="mt-4 text-sm text-blue-600 hover:underline"
              >
                Adicionar notícia manualmente
              </button>
            </div>
          ) : (
            <NewsFeedList items={filtered} />
          )}
        </div>
      </div>
    </AppLayout>
  );
}
