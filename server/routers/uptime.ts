import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { siteMonitorSettings } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import {
  getOrCreateMonitorSettings,
  getSiteMonitorDashboard,
  runSiteMonitorCheck,
} from "../uptime/siteMonitorService";

export const uptimeRouter = router({
  /** Status e estatísticas para o dashboard */
  dashboard: publicProcedure
    .input(z.object({ hours: z.number().min(1).max(168).default(24) }).optional())
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return null;
      return getSiteMonitorDashboard(db, input?.hours ?? 24);
    }),

  /** Configurações de monitoramento */
  getSettings: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;
    return getOrCreateMonitorSettings(db);
  }),

  /** Salva configurações */
  saveSettings: publicProcedure
    .input(
      z.object({
        monitorUrl: z.string().url(),
        enabled: z.boolean(),
        slowThresholdMs: z.number().min(500).max(60000),
        alertOnDown: z.boolean(),
        alertOnSlow: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      const settings = await getOrCreateMonitorSettings(db);
      await db
        .update(siteMonitorSettings)
        .set(input)
        .where(eq(siteMonitorSettings.id, settings.id));

      return { success: true };
    }),

  /** Dispara verificação manual imediata */
  runCheck: publicProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Banco de dados indisponível");

    const host = ctx.req.headers.host ?? "localhost:3000";
    const protocol = ctx.req.protocol ?? "http";
    const dashboardUrl = `${protocol}://${host}`;

    const result = await runSiteMonitorCheck(db, {
      dashboardUrl,
      force: true,
    });

    if (result.skipped) {
      return { success: false, message: "Monitoramento desativado" };
    }

    return {
      success: true,
      status: result.status,
      responseTimeMs: result.responseTimeMs,
      statusCode: result.statusCode,
      errorMessage: result.errorMessage,
    };
  }),
});
