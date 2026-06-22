/**
 * Dados Simulados para Natasha Monitor 2026
 * Estrutura de mocks para desenvolvimento e testes
 * Pronto para ser substituído por dados reais de API
 */

import type { DashboardData } from '@/types';

export const mockDashboardData: DashboardData = {
  metrics: {
    positivas: {
      value: 34,
      percentageChange: 12,
      trend: 'up',
      label: 'em relação às 24h anteriores',
    },
    neutras: {
      value: 17,
      percentageChange: 2,
      trend: 'stable',
      label: 'em relação às 24h anteriores',
    },
    negativas: {
      value: 8,
      percentageChange: -25,
      trend: 'down',
      label: 'em relação às 24h anteriores',
    },
    total: {
      value: 59,
      percentageChange: 0,
      trend: 'stable',
      label: 'nas últimas 24 horas',
    },
  },
  timeSeries: [
    { time: '-72h', positivas: 20, neutras: 12, negativas: 8 },
    { time: '-48h', positivas: 25, neutras: 14, negativas: 10 },
    { time: '-24h', positivas: 30, neutras: 16, negativas: 12 },
    { time: 'Agora', positivas: 34, neutras: 17, negativas: 8 },
  ],
  sentimentDistribution: {
    positivas: 34,
    neutras: 17,
    negativas: 8,
    total: 59,
  },
  alerts: [
    {
      id: '1',
      type: 'negative',
      title: 'Aumento de menções negativas',
      description:
        'Houve um aumento de 25% nas menções negativas nas últimas 24 horas.',
      timestamp: '18/06/2026 às 22:00',
      icon: '⚠️',
    },
    {
      id: '2',
      type: 'positive',
      title: 'Aumento de menções positivas',
      description:
        'Houve um aumento de 12% nas menções positivas nas últimas 24 horas.',
      timestamp: '18/06/2026 às 21:30',
      icon: '📈',
    },
    {
      id: '3',
      type: 'update',
      title: 'Próxima atualização',
      description: 'Novos dados disponíveis em 18/06/2026 às 22:00',
      timestamp: '18/06/2026 às 22:00',
      icon: '🕐',
    },
  ],
  news: [
    {
      id: '1',
      date: '18/06/2026',
      time: '20:45',
      source: 'MidiaNews',
      sentiment: 'positiva',
      title: 'Dra. Natasha apresenta propostas para saúde e recebe apoio de lideranças',
      summary: 'A pré-candidata destacou investimentos...',
      actions: 'Ver matéria',
    },
    {
      id: '2',
      date: '18/06/2026',
      time: '20:15',
      source: 'Gazeta Digital',
      sentiment: 'negativa',
      title: 'Adversários criticam fala de Dra. Natasha sobre segurança pública',
      summary: 'Declaração repercutiu negativamente...',
      actions: 'Ver matéria',
    },
    {
      id: '3',
      date: '18/06/2026',
      time: '19:50',
      source: 'Olhar Direto',
      sentiment: 'neutra',
      title: 'Dra. Natasha participa de sabatina em programa de TV local',
      summary: 'Entrevista abordou temas como educação...',
      actions: 'Ver matéria',
    },
    {
      id: '4',
      date: '18/06/2026',
      time: '19:20',
      source: 'RD News',
      sentiment: 'positiva',
      title: 'Popularidade de Dra. Natasha cresce entre mulheres em MT, aponta pesquisa',
      summary: 'Levantamento mostra avanço significativo...',
      actions: 'Ver matéria',
    },
    {
      id: '5',
      date: '18/06/2026',
      time: '18:40',
      source: 'HiperNotícias',
      sentiment: 'negativa',
      title: 'Aliado do governo estadual faz críticas à pré-candidata de Dra. Natasha',
      summary: 'Deputado afirmou que propostas são...',
      actions: 'Ver matéria',
    },
  ],
  lastUpdate: '18/06/2026 21:00',
};

export const mockSourceLogos: Record<string, string> = {
  MidiaNews: '📰',
  'Gazeta Digital': '📄',
  'Olhar Direto': '👁️',
  'RD News': '📺',
  HiperNotícias: '🔔',
};
