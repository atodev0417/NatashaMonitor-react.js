/**
 * Layout responsivo — MobileLayout em telas pequenas, Sidebar + conteúdo no desktop.
 */
import Sidebar from "@/components/Sidebar";
import MobileLayout from "@/components/MobileLayout";
import { useIsMobile } from "@/hooks/useMobile";

interface AppLayoutProps {
  children: React.ReactNode;
  activeItem?: string;
  title?: string;
  /** Cabeçalho interno exibido apenas no desktop (ex: Header com sino) */
  header?: React.ReactNode;
}

export default function AppLayout({
  children,
  activeItem,
  title,
  header,
}: AppLayoutProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return <MobileLayout title={title}>{children}</MobileLayout>;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem={activeItem} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {header}
        <main className="flex-1 overflow-y-auto min-h-0">{children}</main>
      </div>
    </div>
  );
}
