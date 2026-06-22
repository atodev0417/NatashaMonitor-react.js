/**
 * Componente AiNewsSection — Alertas de Dra. Natasha Governadora
 * Exibe alertas coletados sobre a candidata na internet com classificação por categoria
 */

import { trpc } from "@/lib/trpc";
import {
  Bell, ExternalLink, RefreshCw, TrendingUp, TrendingDown,
  Mic, Users, AlertCircle, Star, Calendar, Search, Loader2,
} from "lucide-react";
import { toast } from "sonner";

const relevanceBadge: Record<string, { label: string; className: string }> = {
  alta:  { label: "Alta relevância",  className: "bg-blue-100 text-blue-700 border border-blue-200" },
  media: { label: "Média relevância", className: "bg-gray-100 text-gray-600 border border-gray-200" },
  baixa: { label: "Baixa relevância", className: "bg-slate-50 text-slate-500 border border-slate-200" },
};

const categoryConfig: Record<string, { icon: React.ReactNode; color: string }> = {
  "Proposta":    { icon: <Star className="w-4 h-4" />,        color: "bg-green-50 text-green-600" },
  "Pesquisa":    { icon: <TrendingUp className="w-4 h-4" />,  color: "bg-blue-50 text-blue-600" },
  "Crítica":     { icon: <TrendingDown className="w-4 h-4" />,color: "bg-red-50 text-red-600" },
  "Apoio":       { icon: <Users className="w-4 h-4" />,       color: "bg-purple-50 text-purple-600" },
  "Entrevista":  { icon: <Mic className="w-4 h-4" />,         color: "bg-yellow-50 text-yellow-600" },
  "Polêmica":    { icon: <AlertCircle className="w-4 h-4" />, color: "bg-orange-50 text-orange-600" },
  "Evento":      { icon: <Calendar className="w-4 h-4" />,    color: "bg-teal-50 text-teal-600" },
  "Repercussão": { icon: <Bell className="w-4 h-4" />,        color: "bg-indigo-50 text-indigo-600" },
};

function formatDate(date: Date | string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function AiNewsSection() {
  const utils = trpc.useUtils();
  const { data, isLoading, refetch } = trpc.aiNews.list.useQuery({ limit: 10, days: 7 });

  const collectMutation = trpc.aiNews.triggerManualCollection.useMutation({
    onMutate: () => {
      toast.loading("Buscando alertas sobre a Dra. Natasha...", { id: "natasha-collect" });
    },
    onSuccess: (result) => {
      toast.success(
        `✅ ${result.saved} alertas coletados com sucesso!`,
        { id: "natasha-collect", duration: 4000 }
      );
      utils.aiNews.list.invalidate();
      utils.aiNews.dailySummary.invalidate();
    },
    onError: (err) => {
      toast.error(`Erro ao coletar alertas: ${err.message}`, { id: "natasha-collect", duration: 5000 });
    },
  });

  const items = data?.items ?? [];
  const lastCollected = data?.lastCollected ?? null;
  const isBusy = collectMutation.isPending;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-900 to-blue-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
            <Bell className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Alertas de Dra. Natasha Governadora
            </h2>
            <p className="text-xs text-blue-200">
              Monitoramento inteligente · Fontes de MT e Nacional · Coleta automática às 08:00
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastCollected && (
            <span className="text-xs text-blue-200 hidden sm:block">
              Última coleta: {formatDate(lastCollected)}
            </span>
          )}

          <button
            onClick={() => refetch()}
            disabled={isLoading || isBusy}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white/70 hover:text-white transition-colors disabled:opacity-40"
            title="Recarregar lista"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={() => collectMutation.mutate()}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-blue-50 active:scale-95 text-blue-900 text-xs font-bold transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
            title="Buscar alertas agora"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Buscando...
              </>
            ) : (
              <>
                <Search className="w-3.5 h-3.5" />
                Buscar Agora
              </>
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-gray-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-10">
            <Bell className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-500">Nenhum alerta coletado ainda</p>
            <p className="text-xs text-gray-400 mt-1 mb-4">
              A coleta automática ocorre diariamente às 08:00 (horário de Cuiabá)
            </p>
            <button
              onClick={() => collectMutation.mutate()}
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition-all disabled:opacity-60 shadow-sm"
            >
              {isBusy ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Buscando...</>
              ) : (
                <><Search className="w-4 h-4" /> Buscar Alertas Agora</>
              )}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {items.map(item => {
              const badge = relevanceBadge[item.relevance ?? "media"];
              const catConfig = categoryConfig[item.category ?? "Evento"] ?? categoryConfig["Evento"];
              return (
                <div key={item.id} className="py-3 flex gap-3 group">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${catConfig.color}`}>
                    {catConfig.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-xs font-bold text-blue-900">{item.source}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.className}`}>
                            {badge.label}
                          </span>
                          {item.category && (
                            <span className="text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full border border-gray-100">
                              {item.category}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-gray-900 leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                          {item.summary}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(item.publishedAt)}
                        </p>
                      </div>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-shrink-0 text-blue-400 hover:text-blue-700 transition-colors mt-0.5"
                          title="Ver matéria"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      {items.length > 0 && (
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <span className="text-xs text-gray-400">
            {data?.total ?? 0} alertas nos últimos 7 dias
          </span>
          <span className="text-xs text-blue-800 font-medium">
            Análise automática via IA · Fontes: MT + Nacional
          </span>
        </div>
      )}
    </div>
  );
}
