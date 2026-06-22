/**
 * Componente Header
 * Cabeçalho superior com sino de alertas funcional e menu dropdown do Administrador
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { Bell, ChevronDown, Settings, LogOut, User, X, AlertTriangle, TrendingUp, Clock } from 'lucide-react';
import { useLocation } from 'wouter';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';

interface HeaderProps {
  lastUpdate?: string;
}


export default function Header({ lastUpdate }: HeaderProps) {
  const [, navigate] = useLocation();
  const { user, logout } = useAuth();

  const [alertsOpen, setAlertsOpen]   = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [readAlerts, setReadAlerts]   = useState<number[]>([]);

  const alertsRef  = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Notificações reais do banco — atualiza a cada 2 minutos
  const { data: bellNotifications = [] } = trpc.news.bellNotifications.useQuery(
    undefined,
    { refetchInterval: 2 * 60 * 1000 }
  );

  const unreadCount = bellNotifications.filter((a) => !readAlerts.includes(a.id)).length;

  // Relógio em tempo real no fuso de Cuiabá (UTC-4)
  const getCuiabaTime = useCallback(() => {
    return new Date().toLocaleString('pt-BR', {
      timeZone: 'America/Cuiaba',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, []);

  const [currentTime, setCurrentTime] = useState(getCuiabaTime);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(getCuiabaTime()), 30000);
    return () => clearInterval(timer);
  }, [getCuiabaTime]);

  const displayUpdate = lastUpdate ?? currentTime;

  const userName = user?.name ?? 'Administrador';
  const userInitial = userName[0]?.toUpperCase() ?? 'A';

  // Fechar painéis ao clicar fora
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMarkAllRead = () => setReadAlerts(bellNotifications.map((a) => a.id));

  const alertIcon = (type: 'negative' | 'positive' | 'info') => {
    if (type === 'negative') return <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />;
    if (type === 'positive') return <TrendingUp size={16} className="text-green-500 flex-shrink-0 mt-0.5" />;
    return <Clock size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />;
  };

  const alertBg = (type: 'negative' | 'positive' | 'info') => {
    if (type === 'negative') return 'bg-red-50 border-red-100';
    if (type === 'positive') return 'bg-green-50 border-green-100';
    return 'bg-blue-50 border-blue-100';
  };

  return (
    <header className="bg-white border-b border-gray-200 px-4 md:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-30">
      <div className="min-w-0">
        <h1 className="text-lg md:text-xl font-bold text-gray-900 truncate">Bem-vindo, {userName}</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Acompanhe em tempo real o que falam sobre a Dra. Natasha na imprensa.
        </p>
      </div>

      <div className="flex items-center gap-4">
        {/* Última atualização */}
        <div className="text-right hidden md:block">
          <p className="text-xs text-gray-400">Última atualização</p>
          <p className="text-sm font-semibold text-gray-700">{displayUpdate}</p>
        </div>

        {/* ── Sino de Alertas ── */}
        <div className="relative" ref={alertsRef}>
          <button
            onClick={() => { setAlertsOpen((v) => !v); setUserMenuOpen(false); }}
            className="relative p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Alertas"
          >
            <Bell size={22} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Painel de alertas */}
          {alertsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-900">
                  Alertas
                  {unreadCount > 0 && (
                    <span className="ml-2 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Marcar todos como lidos
                    </button>
                  )}
                  <button
                    onClick={() => setAlertsOpen(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                {bellNotifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-gray-400">
                    Sem notificações no momento
                  </div>
                ) : bellNotifications.map((alert) => {
                  const isRead = readAlerts.includes(alert.id);
                  return (
                    <div
                      key={alert.id}
                      className={`px-4 py-3 flex gap-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                        isRead ? 'opacity-60' : ''
                      }`}
                      onClick={() => setReadAlerts((prev) => [...prev, alert.id])}
                    >
                      {alertIcon(alert.type)}
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-semibold ${isRead ? 'text-gray-500' : 'text-gray-900'}`}>
                          {alert.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{alert.message}</p>
                        <p className="text-xs text-gray-400 mt-1">{alert.time}</p>
                      </div>
                      {!isRead && (
                        <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />
                      )}
                    </div>
                  );
                }                )}
              </div>

              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <button
                  onClick={() => { navigate('/configuracoes/alertas'); setAlertsOpen(false); }}
                  className="text-xs text-blue-600 hover:underline w-full text-center"
                >
                  Configurar alertas →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Menu do Administrador ── */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => { setUserMenuOpen((v) => !v); setAlertsOpen(false); }}
            className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {userInitial}
            </div>
            <span className="text-sm font-medium hidden sm:block">{userName}</span>
            <ChevronDown
              size={15}
              className={`text-gray-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Dropdown do usuário */}
          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
              {/* Info do usuário */}
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                <p className="text-sm font-semibold text-gray-900 truncate">{userName}</p>
                {user?.email && (
                  <p className="text-xs text-gray-500 truncate mt-0.5">{user.email}</p>
                )}
                {user?.role === 'admin' && (
                  <span className="inline-block mt-1 text-xs bg-indigo-100 text-indigo-700 font-semibold px-2 py-0.5 rounded-full">
                    Administrador
                  </span>
                )}
              </div>

              {/* Ações */}
              <div className="py-1">
                <button
                  onClick={() => { navigate('/usuarios'); setUserMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                >
                  <User size={15} className="text-gray-400" />
                  Meu Perfil
                </button>
                <button
                  onClick={() => { navigate('/configuracoes/alertas'); setUserMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                >
                  <Settings size={15} className="text-gray-400" />
                  Configurações
                </button>
              </div>

              <div className="border-t border-gray-100 py-1">
                <button
                  onClick={() => { logout(); setUserMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
                >
                  <LogOut size={15} />
                  Sair do Sistema
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
