/**
 * MobileLayout — Layout responsivo para dispositivos móveis
 * Inclui header compacto e bottom navigation bar (padrão de apps mobile)
 */
import { useState, useRef, useEffect } from 'react';
import { Home, Bell, Calendar, Globe, Settings, Menu, X, LogOut, Users, ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';

interface MobileLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function MobileLayout({ children, title = 'Dashboard' }: MobileLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Notificações reais
  const { data: bellNotifications = [] } = trpc.news.bellNotifications.useQuery(
    undefined,
    { refetchInterval: 2 * 60 * 1000 }
  );
  const [readAlerts, setReadAlerts] = useState<number[]>([]);
  const unreadCount = bellNotifications.filter((a) => !readAlerts.includes(a.id)).length;

  const bottomNav = [
    { id: '/',               label: 'Dashboard',  icon: Home },
    { id: '/noticias/24h',   label: '24h',        icon: Calendar },
    { id: '/noticias/48h',   label: '48h',        icon: Calendar },
    { id: '/noticias/72h',   label: '72h',        icon: Calendar },
    { id: '/configuracoes/alertas', label: 'Alertas', icon: Bell },
  ];

  const drawerItems = [
    { label: 'Dashboard',      href: '/',                      icon: Home },
    { label: 'Notícias 24h',   href: '/noticias/24h',          icon: Calendar },
    { label: 'Notícias 48h',   href: '/noticias/48h',          icon: Calendar },
    { label: 'Notícias 72h',   href: '/noticias/72h',          icon: Calendar },
    { label: 'Alertas',        href: '/configuracoes/alertas', icon: Bell },
    { label: 'Fontes',         href: '/fontes',                icon: Globe },
    { label: 'Usuários',       href: '/usuarios',              icon: Users },
    { label: 'Configurações',  href: '/configuracoes/alertas', icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === '/') return location === '/';
    return location.startsWith(href);
  };

  // Fechar drawer ao navegar
  useEffect(() => { setDrawerOpen(false); }, [location]);

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
      {/* ── Header Mobile ── */}
      <header className="bg-blue-900 text-white px-4 py-3 flex items-center justify-between flex-shrink-0 safe-area-top">
        <button
          onClick={() => setDrawerOpen(true)}
          className="p-1.5 rounded-lg hover:bg-blue-800 transition-colors"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-blue-900 text-xs font-bold">🌍</div>
          <div className="text-center">
            <p className="text-xs font-bold leading-tight">DRA. NATASHA</p>
            <p className="text-[10px] text-red-300 font-bold leading-tight">MONITOR 2026</p>
          </div>
        </div>

        <button
          onClick={() => {}}
          className="relative p-1.5 rounded-lg hover:bg-blue-800 transition-colors"
        >
          <Bell size={22} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </header>

      {/* ── Drawer lateral ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          {/* Painel */}
          <div className="relative w-72 bg-blue-900 text-white flex flex-col h-full z-10 shadow-2xl">
            {/* Cabeçalho do drawer */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-blue-800">
              <div>
                <p className="font-bold text-sm">Dra. Natasha Monitor</p>
                <p className="text-xs text-blue-300">{user?.name ?? 'Administrador'}</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1 hover:bg-blue-800 rounded">
                <X size={20} />
              </button>
            </div>

            {/* Foto */}
            <div className="px-4 pt-3 pb-2">
              <img
                src="/manus-storage/natasha-novo_3fdfdd74.png"
                alt="Dra. Natasha"
                className="w-full rounded-lg object-cover max-h-36"
              />
            </div>

            {/* Menu */}
            <nav className="flex-1 overflow-y-auto py-2">
              {drawerItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link key={item.label} href={item.href}>
                    <div className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-colors cursor-pointer ${
                      active ? 'bg-white/20 text-white' : 'text-blue-200 hover:bg-white/10 hover:text-white'
                    }`}>
                      <Icon size={18} />
                      <span className="text-sm font-medium">{item.label}</span>
                      <ChevronRight size={14} className="ml-auto opacity-50" />
                    </div>
                  </Link>
                );
              })}
            </nav>

            {/* Sair */}
            <div className="border-t border-blue-800 p-4">
              <button
                onClick={logout}
                className="flex items-center gap-3 text-red-300 hover:text-red-200 transition-colors w-full"
              >
                <LogOut size={18} />
                <span className="text-sm font-medium">Sair do Sistema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Conteúdo principal ── */}
      <main className="flex-1 overflow-y-auto pb-20">
        {children}
      </main>

      {/* ── Bottom Navigation ── */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around px-2 py-1 z-40 safe-area-bottom">
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.id);
          return (
            <Link key={item.id} href={item.id}>
              <div className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                active ? 'text-blue-900' : 'text-gray-400'
              }`}>
                <div className={`p-1.5 rounded-lg ${active ? 'bg-blue-100' : ''}`}>
                  <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                </div>
                <span className={`text-[10px] font-medium ${active ? 'text-blue-900' : 'text-gray-400'}`}>
                  {item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
