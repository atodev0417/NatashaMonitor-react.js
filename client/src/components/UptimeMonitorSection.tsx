/**
 * Widget de monitoramento de disponibilidade do site
 * Exibe status atual, uptime e gráfico de tempo de resposta
 */

import { Activity, AlertTriangle, CheckCircle, Clock, ExternalLink, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

const STATUS_CONFIG = {
  up: {
    label: "Online",
    color: "text-green-700",
    bg: "bg-green-50 border-green-200",
    icon: CheckCircle,
    dot: "bg-green-500",
  },
  slow: {
    label: "Lento",
    color: "text-yellow-700",
    bg: "bg-yellow-50 border-yellow-200",
    icon: Clock,
    dot: "bg-yellow-500",
  },
  down: {
    label: "Offline",
    color: "text-red-700",
    bg: "bg-red-50 border-red-200",
    icon: AlertTriangle,
    dot: "bg-red-500",
  },
} as const;

export default function UptimeMonitorSection() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const { data, isLoading, isFetching } = trpc.uptime.dashboard.useQuery(
    { hours: 24 },
    { refetchInterval: 60 * 1000 }
  );

  const runCheck = trpc.uptime.runCheck.useMutation({
    onSuccess: () => {
      utils.uptime.dashboard.invalidate();
      utils.uptime.getSettings.invalidate();
    },
  });

  if (isLoading || !data) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-48 mb-4" />
        <div className="h-24 bg-gray-100 rounded" />
      </div>
    );
  }

  const statusKey = (data.current.status ?? "up") as keyof typeof STATUS_CONFIG;
  const status = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.up;
  const StatusIcon = status.icon;

  const fmtTime = (d: Date | string | null) =>
    d
      ? new Date(d).toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "America/Cuiaba",
        })
      : "—";

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Activity size={20} className="text-blue-700" />
          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
              Disponibilidade do Site
            </h3>
            <p className="text-xs text-gray-500 mt-0.5 truncate max-w-md">
              {data.settings.monitorUrl}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => runCheck.mutate()}
            disabled={runCheck.isPending}
            className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-blue-700 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-blue-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} className={runCheck.isPending || isFetching ? "animate-spin" : ""} />
            Verificar agora
          </button>
          <button
            onClick={() => navigate("/configuracoes/monitoramento")}
            className="flex items-center gap-1 text-xs text-blue-600 hover:underline font-semibold"
          >
            Configurar <ExternalLink size={12} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className={`rounded-lg border p-4 ${status.bg}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-2.5 h-2.5 rounded-full ${status.dot}`} />
            <StatusIcon size={16} className={status.color} />
            <span className={`text-xs font-bold uppercase ${status.color}`}>{status.label}</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {data.current.responseTimeMs != null ? `${data.current.responseTimeMs} ms` : "—"}
          </p>
          <p className="text-xs text-gray-500 mt-1">Última verificação: {fmtTime(data.current.lastCheckedAt)}</p>
        </div>

        <div className="rounded-lg border border-gray-200 p-4 bg-gray-50">
          <p className="text-xs font-semibold text-gray-500 uppercase">Uptime (24h)</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{data.stats.uptimePercent}%</p>
          <p className="text-xs text-gray-500 mt-1">{data.stats.totalChecks} verificações</p>
        </div>

        <div className="rounded-lg border border-gray-200 p-4 bg-gray-50">
          <p className="text-xs font-semibold text-gray-500 uppercase">Tempo médio</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{data.stats.avgResponseTimeMs} ms</p>
          <p className="text-xs text-gray-500 mt-1">Limite lento: {data.settings.slowThresholdMs} ms</p>
        </div>

        <div className="rounded-lg border border-gray-200 p-4 bg-gray-50">
          <p className="text-xs font-semibold text-gray-500 uppercase">Incidentes (24h)</p>
          <p className="text-2xl font-bold text-red-600 mt-2">{data.stats.downCount}</p>
          <p className="text-xs text-gray-500 mt-1">{data.stats.slowCount} lentidão</p>
        </div>
      </div>

      {data.chartData.length > 0 ? (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" unit="ms" />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v: number) => [`${v} ms`, "Resposta"]}
              />
              <ReferenceLine
                y={data.settings.slowThresholdMs}
                stroke="#eab308"
                strokeDasharray="4 4"
                label={{ value: "Lento", fontSize: 10, fill: "#ca8a04" }}
              />
              <Line
                type="monotone"
                dataKey="responseTimeMs"
                stroke="#1e3a8a"
                strokeWidth={2}
                dot={false}
                name="Tempo de resposta"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="text-center py-8 text-gray-400 text-sm">
          Nenhuma verificação registrada ainda. Clique em &quot;Verificar agora&quot; ou aguarde o cron automático.
        </div>
      )}
    </div>
  );
}
