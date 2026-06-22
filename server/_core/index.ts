import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { collectNewsHandler } from "../handlers/collectNews";
import { collectAiNewsHandler } from "../handlers/collectAiNews";
import { dailyReportHandler } from "../handlers/dailyReport";
import { uptimeCheckHandler } from "../handlers/uptimeCheck";
import { getDb } from "../db";
import { portals } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { ENV } from "./env";
import { NEWS_COLLECT_CRON_UTC, NEWS_COLLECT_INTERVAL_HOURS } from "../../shared/collectionSchedule";

function logGeminiStatus() {
  if (ENV.geminiApiKey) {
    console.log(`[Gemini] Configured — model: ${ENV.geminiModel}`);
  } else {
    console.warn(
      "[Gemini] GEMINI_API_KEY is not configured. Sentiment analysis and AI features will fail until you set it in .env"
    );
  }
  console.log(
    `[collect-news] Coleta automática: intervalo mínimo ${NEWS_COLLECT_INTERVAL_HOURS}h (cron AGENT recomendado UTC: ${NEWS_COLLECT_CRON_UTC})`
  );
}

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  logGeminiStatus();
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // Coleta automática de notícias via AGENT cron (recomendado: a cada 4h — ver shared/collectionSchedule.ts)
  app.post("/api/scheduled/collect-news", collectNewsHandler);

  // Endpoint para coleta diária de notícias de IA via AGENT cron
  app.post("/api/scheduled/collect-ai-news", collectAiNewsHandler);

  // Endpoint para envio do relatório diário por e-mail via Heartbeat cron
  app.post("/api/scheduled/daily-report", dailyReportHandler);

  // Verificação de disponibilidade e desempenho do site (recomendado: a cada 5 min)
  app.post("/api/scheduled/uptime-check", uptimeCheckHandler);

  // Health check público para monitoramento externo
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "natasha-monitor-2026",
      timestamp: new Date().toISOString(),
    });
  });

  // Endpoint público para o AGENT cron ler os portais ativos
  app.get("/api/scheduled/portals-list", async (_req, res) => {
    try {
      const db = await getDb();
      if (!db) return res.json({ portals: [] });
      const activePortals = await db.select().from(portals).where(eq(portals.active, true));
      return res.json({ portals: activePortals.map(p => ({ id: p.id, name: p.name, url: p.url })) });
    } catch (err) {
      return res.status(500).json({ error: String(err) });
    }
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Resposta JSON para rotas /api não encontradas (nunca SPA)
  app.use("/api", (_req, res) => {
    res.status(404).json({ ok: false, error: "API route not found" });
  });

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
