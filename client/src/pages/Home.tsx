/**
 * Página Principal - Natasha Monitor 2026
 * Dashboard com dados reais do banco
 */

import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import MetricCard from '@/components/MetricCard';
import EvolutionLineChart from '@/components/LineChart';
import DonutChart from '@/components/DonutChart';
import AlertsSection from '@/components/AlertsSection';
import NewsTable from '@/components/NewsTable';
import UptimeMonitorSection from '@/components/UptimeMonitorSection';
import { trpc } from '@/lib/trpc';
import { useLocation } from 'wouter';
import { useState } from 'react';

export default function Home() {
  const [, navigate] = useLocation();
  // Dados reais do banco — atualiza automaticamente a cada 2 minutos
  const { data: realNews } = trpc.news.list.useQuery({ limit: 10 }, { refetchInterval: 2 * 60 * 1000 });
  const { data: realStats } = trpc.news.stats.useQuery(undefined, { refetchInterval: 2 * 60 * 1000 });

  // Período selecionado para o gráfico de linha
  const [chartHours, setChartHours] = useState<24 | 48 | 72>(24);

  // Série temporal real agrupada por período
  const { data: realTimeSeries = [] } = trpc.news.timeSeries.useQuery(
    { hours: chartHours },
    { refetchInterval: 2 * 60 * 1000 }
  );

  // Alertas dinâmicos baseados nos dados reais de coleta e sentimento
  const { data: dynamicAlerts = [] } = trpc.news.dynamicAlerts.useQuery(
    undefined,
    { refetchInterval: 2 * 60 * 1000 }
  );

  // Métricas sempre baseadas em dados reais (zeros quando não há dados)
  const metrics = {
    positivas: {
      value: realStats?.positivas.value ?? 0,
      percentageChange: realStats?.positivas.change ?? 0,
      label: 'em relação às 24h anteriores',
      trend: (realStats?.positivas.change ?? 0) >= 0 ? 'up' as const : 'down' as const,
    },
    neutras: {
      value: realStats?.neutras.value ?? 0,
      percentageChange: realStats?.neutras.change ?? 0,
      label: 'em relação às 24h anteriores',
      trend: (realStats?.neutras.change ?? 0) >= 0 ? 'up' as const : 'down' as const,
    },
    negativas: {
      value: realStats?.negativas.value ?? 0,
      percentageChange: realStats?.negativas.change ?? 0,
      label: 'em relação às 24h anteriores',
      trend: (realStats?.negativas.change ?? 0) >= 0 ? 'up' as const : 'down' as const,
    },
    total: {
      value: realStats?.total.value ?? 0,
      percentageChange: 0,
      label: 'nas últimas 24 horas',
      trend: 'up' as const,
    },
  };

  // Notícias reais — sem fallback para mock
  const displayNews = (realNews ?? []).map((n) => ({
    id: String(n.id),
    date: new Date(n.publishedAt).toLocaleDateString('pt-BR'),
    time: new Date(n.publishedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    source: n.portalName,
    sourceLogo: '📰',
    sentiment: n.sentiment as 'positiva' | 'neutra' | 'negativa',
    title: n.title,
    summary: n.summary ?? '',
    actions: 'Ver matéria',
    url: n.url ?? '#',
  }));

  // Distribuição real para o donut
  const donutData = {
    positivas: realStats?.positivas.value ?? 0,
    neutras: realStats?.neutras.value ?? 0,
    negativas: realStats?.negativas.value ?? 0,
    total: realStats?.total.value ?? 0,
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="dashboard" />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto">
          <div className="p-8 space-y-8">
            {/* Cards de métricas */}
            <section>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard title="Positivas" data={metrics.positivas} icon="😊" color="green" />
                <MetricCard title="Neutras" data={metrics.neutras} icon="😐" color="yellow" />
                <MetricCard title="Negativas" data={metrics.negativas} icon="😢" color="red" />
                <MetricCard title="Total de Menções" data={metrics.total} icon="📋" color="blue" showChart={false} />
              </div>
            </section>

            {/* Gráficos */}
            <section>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <EvolutionLineChart
                  data={realTimeSeries}
                  selectedPeriod={chartHours}
                  onPeriodChange={setChartHours}
                />
                <DonutChart data={donutData} />
              </div>
            </section>

            {/* Alertas */}
            <section>
              <AlertsSection alerts={dynamicAlerts} />
            </section>

            {/* Monitoramento de disponibilidade */}
            <section>
              <UptimeMonitorSection />
            </section>

            {/* Tabela de notícias */}
            <section>
              <NewsTable news={displayNews} onVerTodas={() => navigate('/noticias/24h')} />
            </section>


            <footer className="text-center py-8 text-xs text-gray-500">
              <p>Criado por Antonio Carlos Candia Junior.</p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
