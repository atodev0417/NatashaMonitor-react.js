/**
 * HomeMobile — Dashboard otimizado para dispositivos móveis
 * Cards empilhados, gráficos compactos, tabela simplificada
 */
import { useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Newspaper, ExternalLink, RefreshCw } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import MobileLayout from '@/components/MobileLayout';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts';

const SENTIMENT_COLORS = {
  positivas: '#16a34a',
  neutras:   '#eab308',
  negativas: '#dc2626',
};

export default function HomeMobile() {
  const [chartHours, setChartHours] = useState<24 | 48 | 72>(24);

  const { data: stats, refetch: refetchStats, isFetching: fetchingStats } =
    trpc.news.stats.useQuery(undefined, { refetchInterval: 2 * 60 * 1000 });

  const { data: timeSeries = [] } =
    trpc.news.timeSeries.useQuery({ hours: chartHours }, { refetchInterval: 2 * 60 * 1000 });

  const { data: recentNews = [] } =
    trpc.news.list.useQuery({ limit: 8 }, { refetchInterval: 2 * 60 * 1000 });

  const { data: dynamicAlerts = [] } =
    trpc.news.dynamicAlerts.useQuery(undefined, { refetchInterval: 2 * 60 * 1000 });

  const total      = stats?.total.value      ?? 0;
  const positivas  = stats?.positivas.value  ?? 0;
  const neutras    = stats?.neutras.value    ?? 0;
  const negativas  = stats?.negativas.value  ?? 0;

  const donutData = [
    { name: 'Positivas', value: positivas, color: SENTIMENT_COLORS.positivas },
    { name: 'Neutras',   value: neutras,   color: SENTIMENT_COLORS.neutras },
    { name: 'Negativas', value: negativas, color: SENTIMENT_COLORS.negativas },
  ].filter((d) => d.value > 0);

  const sentimentBadge = (s: string | null) => {
    if (s === 'positive') return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 font-semibold">Positiva</span>;
    if (s === 'negative') return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Negativa</span>;
    return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-yellow-100 text-yellow-700 font-semibold">Neutra</span>;
  };

  return (
    <MobileLayout title="Dashboard">
      <div className="px-4 py-4 space-y-4">

        {/* ── Cabeçalho com hora ── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">Monitoramento</h1>
            <p className="text-xs text-gray-500">Últimas 24 horas</p>
          </div>
          <button
            onClick={() => refetchStats()}
            className={`p-2 rounded-lg bg-blue-50 text-blue-700 ${fetchingStats ? 'animate-spin' : ''}`}
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* ── Cards de métricas ── */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Total',      value: total,     color: 'bg-blue-50  text-blue-900',  icon: Newspaper },
            { label: 'Positivas',  value: positivas, color: 'bg-green-50 text-green-800', icon: TrendingUp },
            { label: 'Neutras',    value: neutras,   color: 'bg-yellow-50 text-yellow-800', icon: Minus },
            { label: 'Negativas',  value: negativas, color: 'bg-red-50   text-red-800',   icon: TrendingDown },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className={`rounded-xl p-3 ${color} flex flex-col gap-1`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</span>
                <Icon size={16} className="opacity-60" />
              </div>
              <span className="text-2xl font-bold">{value}</span>
            </div>
          ))}
        </div>

        {/* ── Gráfico de pizza ── */}
        {donutData.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-3">Distribuição (24h)</h3>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={donutData} dataKey="value" cx="50%" cy="50%" outerRadius={50} innerRadius={28}>
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v}`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 flex-1">
                {donutData.map((d) => (
                  <div key={d.name} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
                    <span className="text-xs text-gray-600">{d.name}</span>
                    <span className="ml-auto text-xs font-bold text-gray-900">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Gráfico de linha ── */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide">Evolução</h3>
            <div className="flex gap-1">
              {([24, 48, 72] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => setChartHours(h)}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors ${
                    chartHours === h ? 'bg-blue-900 text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>
          {timeSeries.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-24 text-gray-400">
              <span className="text-2xl mb-1">📊</span>
              <p className="text-xs">Sem dados para o período</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={timeSeries} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="time" style={{ fontSize: '9px' }} stroke="#9ca3af" />
                <YAxis style={{ fontSize: '9px' }} stroke="#9ca3af" allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="positivas" stroke="#16a34a" strokeWidth={2} dot={false} name="Pos." />
                <Line type="monotone" dataKey="neutras"   stroke="#eab308" strokeWidth={2} dot={false} name="Neu." />
                <Line type="monotone" dataKey="negativas" stroke="#dc2626" strokeWidth={2} dot={false} name="Neg." />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ── Alertas ── */}
        {dynamicAlerts.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-3">Alertas</h3>
            <div className="space-y-2">
              {dynamicAlerts.map((alert) => (
                <div key={alert.id} className={`flex gap-3 p-3 rounded-lg text-sm ${
                  alert.type === 'negative' ? 'bg-red-50 border border-red-100' :
                  alert.type === 'positive' ? 'bg-green-50 border border-green-100' :
                  'bg-blue-50 border border-blue-100'
                }`}>
                  <span className="text-lg">{alert.icon}</span>
                  <div>
                    <p className="text-xs font-semibold text-gray-900">{alert.title}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{alert.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Últimas notícias ── */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-3">Últimas Notícias</h3>
          {recentNews.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">Nenhuma notícia coletada ainda</p>
          ) : (
            <div className="space-y-3">
              {recentNews.map((n: any) => (
                <div key={n.id} className="flex gap-3 pb-3 border-b border-gray-50 last:border-0 last:pb-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-900 line-clamp-2 leading-snug">{n.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-gray-400">{n.portal}</span>
                      {sentimentBadge(n.sentiment)}
                    </div>
                  </div>
                  {n.url && n.url !== '#' && (
                    <a href={n.url} target="_blank" rel="noopener noreferrer"
                       className="flex-shrink-0 p-1.5 text-blue-500 hover:text-blue-700">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </MobileLayout>
  );
}
