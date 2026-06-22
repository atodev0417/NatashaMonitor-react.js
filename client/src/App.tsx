import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Portals from "./pages/Portals";
import AddNews from "./pages/AddNews";
import News24h from "./pages/News24h";
import News48h from "./pages/News48h";
import News72h from "./pages/News72h";
import AlertSettings from "./pages/AlertSettings";
import UsersPage from "./pages/Users";
import SiteMonitor from "./pages/SiteMonitor";
import HomeMobile from "./pages/HomeMobile";
import NewsMobile from "./pages/NewsMobile";

function Router() {
  return (
    <Switch>
      {/* Rotas desktop */}
      <Route path={"/"} component={Home} />
      <Route path={"/noticias/adicionar"} component={AddNews} />
      <Route path={"/noticias/24h"} component={News24h} />
      <Route path={"/noticias/48h"} component={News48h} />
      <Route path={"/noticias/72h"} component={News72h} />
      <Route path={"/fontes"} component={Portals} />
      <Route path={"/configuracoes/alertas"} component={AlertSettings} />
      <Route path={"/configuracoes/monitoramento"} component={SiteMonitor} />
      <Route path={"/usuarios"} component={UsersPage} />
      {/* Rotas mobile dedicadas */}
      <Route path={"/mobile"} component={HomeMobile} />
      <Route path={"/mobile/noticias/24h"} component={() => <NewsMobile hours={24} />} />
      <Route path={"/mobile/noticias/48h"} component={() => <NewsMobile hours={48} />} />
      <Route path={"/mobile/noticias/72h"} component={() => <NewsMobile hours={72} />} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
