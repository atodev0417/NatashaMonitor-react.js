/**
 * Tipos TypeScript para Natasha Monitor 2026
 * Estrutura centralizada de tipos para todo o projeto
 */

export interface MetricData {
  value: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'stable';
  label: string;
}

export interface TimeSeriesPoint {
  time: string;
  positivas: number;
  neutras: number;
  negativas: number;
}

export interface SentimentDistribution {
  positivas: number;
  neutras: number;
  negativas: number;
  total: number;
}

export interface Alert {
  id: string;
  type: 'negative' | 'positive' | 'update';
  title: string;
  description: string;
  timestamp: string;
  icon: string;
}

export interface News {
  id: string;
  date: string;
  time: string;
  source: string;
  sourceLogo?: string;
  sentiment: 'positiva' | 'neutra' | 'negativa';
  title: string;
  summary: string;
  actions?: string;
  url?: string;
}

export interface DashboardData {
  metrics: {
    positivas: MetricData;
    neutras: MetricData;
    negativas: MetricData;
    total: MetricData;
  };
  timeSeries: TimeSeriesPoint[];
  sentimentDistribution: SentimentDistribution;
  alerts: Alert[];
  news: News[];
  lastUpdate: string;
}
