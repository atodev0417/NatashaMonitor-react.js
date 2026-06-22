/**
 * MobileLayout — Layout responsivo para dispositivos móveis
 * Header compacto, painel de notificações e bottom navigation
 */
import { useState, useRef, useEffect } from "react";
import {
  Home,
  Bell,
  Calendar,
  Globe,
  Settings,
  Menu,
  X,
  LogOut,
  Users,
  ChevronRight,
  Activity,
  Plus,
  AlertTriangle,
  TrendingUp,
  Clock,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

interface MobileLayoutProps {
  children: React.ReactNode;
  title?: string;
}

type NavItem =
  | { type: "link"; id: string; label: string; icon: typeof Home }
  | { type: "drawer"; id: string; label: string; icon: typeof Menu };

export default function MobileLayout({ children, title = "Dashboard" }: MobileLayoutProps) {
  const [location, navigate] = useLocation();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [readAlerts, setReadAlerts] = useState<number[]>([]);
  const alertsRef = useRef<HTMLDivElement>(null);

  const { data: bellNotifications = [] } = trpc.news.bellNotifications.useQuery(undefined, {
    refetchInterval: 2 * 60 * 1000,
  });
  const unreadCount = bellNotifications.filter((a) => !readAlerts.includes(a.id)).length;

  const bottomNav: NavItem[] = [
    { type: "link", id: "/", label: "Início", icon: Home },
    { type: "link", id: "/noticias/24h", label: "24h", icon: Calendar },
    { type: "link", id: "/noticias/48h", label: "48h", icon: Calendar },
    { type: "link", id: "/configuracoes/monitoramento", label: "Site", icon: Activity },
    { type: "drawer", id: "menu", label: "Menu", icon: Menu },
  ];

  const drawerItems = [
    { label: "Dashboard", href: "/", icon: Home },
    { label: "Notícias 24h", href: "/noticias/24h", icon: Calendar },
    { label: "Notícias 48h", href: "/noticias/48h", icon: Calendar },
    { label: "Notícias 72h", href: "/noticias/72h", icon: Calendar },
    { label: "Adicionar notícia", href: "/noticias/adicionar", icon: Plus },
    { label: "Alertas", href: "/configuracoes/alertas", icon: Bell },
    { label: "Monitoramento", href: "/configuracoes/monitoramento", icon: Activity },
    { label: "Fontes", href: "/fontes", icon: Globe },
    { label: "Usuários", href: "/usuarios", icon: Users },
    { label: "Configurações", href: "/configuracoes/alertas", icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location.startsWith(href);
  };

  useEffect(() => {
    setDrawerOpen(false);
  }, [location]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const alertIcon = (type: "negative" | "positive" | "info") => {
    if (type === "negative")
      return <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />;
    if (type === "positive")
      return <TrendingUp size={16} className="text-green-500 flex-shrink-0 mt-0.5" />;
    return <Clock size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />;
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
      <header className="bg-blue-900 text-white px-4 py-3 flex items-center justify-between flex-shrink-0 safe-area-top relative z-40">
        <button
          onClick={() => setDrawerOpen(true)}
          className="p-1.5 rounded-lg hover:bg-blue-800 transition-colors"
          aria-label="Abrir menu"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2 min-w-0 flex-1 justify-center px-2">
          <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-blue-900 text-xs font-bold flex-shrink-0">
            🌍
          </div>
          <div className="text-center min-w-0">
            <p className="text-xs font-bold leading-tight truncate">{title}</p>
            <p className="text-[10px] text-red-300 font-bold leading-tight">MONITOR 2026</p>
          </div>
        </div>

        <div className="relative" ref={alertsRef}>
          <button
            onClick={() => setAlertsOpen((v) => !v)}
            className="relative p-1.5 rounded-lg hover:bg-blue-800 transition-colors"
            aria-label="Notificações"
          >
            <Bell size={22} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {alertsOpen && (
            <div className="absolute right-0 top-full mt-2 w-[min(20rem,calc(100vw-2rem))] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden text-gray-900">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-900">Alertas</h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={() => setReadAlerts(bellNotifications.map((a) => a.id))}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Marcar lidos
                    </button>
                  )}
                  <button onClick={() => setAlertsOpen(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={15} />
                  </button>
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                {bellNotifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-gray-400">
                    Sem notificações no momento
                  </div>
                ) : (
                  bellNotifications.map((alert) => {
                    const isRead = readAlerts.includes(alert.id);
                    return (
                      <div
                        key={alert.id}
                        className={`px-4 py-3 flex gap-3 ${isRead ? "opacity-60" : ""}`}
                        onClick={() => setReadAlerts((prev) => [...prev, alert.id])}
                      >
                        {alertIcon(alert.type)}
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-semibold ${isRead ? "text-gray-500" : "text-gray-900"}`}>
                            {alert.title}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{alert.message}</p>
                          <p className="text-xs text-gray-400 mt-1">{alert.time}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <button
                  onClick={() => {
                    navigate("/configuracoes/alertas");
                    setAlertsOpen(false);
                  }}
                  className="text-xs text-blue-600 hover:underline w-full text-center"
                >
                  Configurar alertas →
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-blue-900 text-white flex flex-col h-full z-10 shadow-2xl safe-area-top">
            <div className="flex items-center justify-between px-4 py-4 border-b border-blue-800">
              <div>
                <p className="font-bold text-sm">Dra. Natasha Monitor</p>
                <p className="text-xs text-blue-300">{user?.name ?? "Administrador"}</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1 hover:bg-blue-800 rounded">
                <X size={20} />
              </button>
            </div>

            <div className="px-4 pt-3 pb-2">
              <img
                src="/manus-storage/natasha-novo_3fdfdd74.png"
                alt="Dra. Natasha"
                className="w-full rounded-lg object-cover max-h-36"
              />
            </div>

            <nav className="flex-1 overflow-y-auto py-2">
              {drawerItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link key={item.label} href={item.href}>
                    <div
                      className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-colors cursor-pointer ${
                        active ? "bg-white/20 text-white" : "text-blue-200 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon size={18} />
                      <span className="text-sm font-medium">{item.label}</span>
                      <ChevronRight size={14} className="ml-auto opacity-50" />
                    </div>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-blue-800 p-4 safe-area-bottom">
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

      <main className="flex-1 overflow-y-auto pb-[calc(4.5rem+env(safe-area-inset-bottom))]">{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around px-1 py-1 z-40 safe-area-bottom">
        {bottomNav.map((item) => {
          const Icon = item.icon;
          if (item.type === "drawer") {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-gray-400"
              >
                <div className="p-1.5 rounded-lg">
                  <Icon size={20} strokeWidth={1.8} />
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          }
          const active = isActive(item.id);
          return (
            <Link key={item.id} href={item.id}>
              <div
                className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active ? "text-blue-900" : "text-gray-400"
                }`}
              >
                <div className={`p-1.5 rounded-lg ${active ? "bg-blue-100" : ""}`}>
                  <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                </div>
                <span className={`text-[10px] font-medium ${active ? "text-blue-900" : "text-gray-400"}`}>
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
