/**
 * Componente Sidebar
 * Barra lateral azul escura com logo, foto da Dra. Natasha e menu de navegação
 */

import { Home, Bell, Settings, Users, LogOut, Calendar, Globe, Activity } from 'lucide-react';
import { Link, useLocation } from 'wouter';

interface SidebarProps {
  activeItem?: string;
}

export default function Sidebar({ activeItem }: SidebarProps) {
  const [location] = useLocation();

  const menuItems = [
    { id: 'dashboard',    label: 'Dashboard',     icon: Home,     href: '/' },
    { id: 'noticias24h',  label: 'Notícias 24h',  icon: Calendar, href: '/noticias/24h' },
    { id: 'noticias48h',  label: 'Notícias 48h',  icon: Calendar, href: '/noticias/48h' },
    { id: 'noticias72h',  label: 'Notícias 72h',  icon: Calendar, href: '/noticias/72h' },
    { id: 'alertas',      label: 'Alertas',        icon: Bell,     href: '/configuracoes/alertas', badge: 3 },
    { id: 'monitoramento',label: 'Monitoramento',  icon: Activity, href: '/configuracoes/monitoramento' },
    { id: 'fontes',       label: 'Fontes',         icon: Globe,    href: '/fontes' },
    { id: 'configuracoes',label: 'Configurações',  icon: Settings, href: '/configuracoes/alertas' },
    { id: 'usuarios',     label: 'Usuários',       icon: Users,    href: '/usuarios' },
  ];

  const isActive = (item: { id: string; href: string }) => {
    if (activeItem) return activeItem === item.id;
    if (item.href === '/') return location === '/';
    return location.startsWith(item.href);
  };

  return (
    <aside className="w-64 bg-blue-900 text-white flex flex-col h-screen overflow-y-auto flex-shrink-0">
      {/* Logo */}
      <div className="p-4 border-b border-blue-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-blue-900 text-xs font-bold">
            🌍
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight">NATASHA</h1>
            <p className="text-xs text-red-400 font-bold">MONITOR</p>
          </div>
        </div>
      </div>

      {/* Foto da Dra. Natasha */}
      <div className="px-4 pt-4">
        <div className="w-full rounded-lg overflow-hidden">
          <img
            src="/manus-storage/natasha-novo_3fdfdd74.png"
            alt="Dra. Natasha Governadora 2026"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Descrição do projeto */}
      <div className="px-4 py-4 border-t border-blue-800 text-center mt-2">
        <p className="text-xs font-bold text-white">Dra. Natasha Monitor 2026</p>
        <p className="text-xs text-blue-200 mt-1 leading-tight">
          Monitoramento inteligente da imprensa de Mato Grosso
        </p>
      </div>

      {/* Menu de navegação */}
      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link key={item.id} href={item.href}>
              <div
                className={`w-full flex items-center gap-3 px-3 py-2 rounded transition-colors text-sm cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-blue-100 hover:bg-blue-800 hover:text-white'
                }`}
              >
                <Icon size={18} />
                <span className="font-medium flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Sair */}
      <div className="px-3 pb-2">
        <Link href="/sair">
          <div className="w-full flex items-center gap-3 px-3 py-2 rounded transition-colors text-sm cursor-pointer text-blue-100 hover:bg-blue-800 hover:text-white">
            <LogOut size={18} />
            <span className="font-medium">Sair</span>
          </div>
        </Link>
      </div>

      {/* Rodapé */}
      <div className="p-4 border-t border-blue-800">
        <div className="flex items-center gap-2 text-xs text-blue-200">
          <Calendar size={14} />
          <div>
            <p className="font-semibold">Última atualização</p>
            <p>
              {new Date().toLocaleDateString('pt-BR')} -{' '}
              {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
