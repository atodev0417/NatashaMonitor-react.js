/**
 * Handler: POST /api/scheduled/uptime-check
 * Verifica disponibilidade e desempenho do site via Heartbeat cron.
 * Recomendado: a cada 5 minutos (expressão cron de 6 campos em UTC).
 */

import type { Request, Response } from "express";
import { sdk } from "../_core/sdk";
import { getDb } from "../db";
import { runSiteMonitorCheck } from "../uptime/siteMonitorService";

export async function uptimeCheckHandler(req: Request, res: Response) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron) {
      return res.status(403).json({ error: "cron-only endpoint" });
    }

    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: "Banco de dados indisponível" });
    }

    const dashboardUrl = `${req.protocol}://${req.get("host")}`;
    const result = await runSiteMonitorCheck(db, { dashboardUrl });

    if (result.skipped) {
      return res.json({ ok: true, skipped: result.reason });
    }

    console.log(
      `[uptime-check] ${result.status} — ${result.responseTimeMs}ms (${result.statusCode ?? "—"})`
    );

    return res.json({
      ok: true,
      status: result.status,
      responseTimeMs: result.responseTimeMs,
      statusCode: result.statusCode,
    });
  } catch (err) {
    console.error("[uptime-check] Handler error:", err);
    return res.status(500).json({ error: String(err) });
  }
}
