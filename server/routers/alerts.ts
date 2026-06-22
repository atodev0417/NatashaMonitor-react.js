import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { alertSettings } from "../../drizzle/schema";
import { sendNegativeAlert, sendDailyReport, sendUrgentAlert, validateResendKey } from "../email";

export const alertsRouter = router({
  /** Busca as configurações de alerta (cria padrão se não existir) */
  getSettings: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;
    const rows = await db.select().from(alertSettings).limit(1);
    if (rows.length > 0) return rows[0];
    // Cria configuração padrão
    await db.insert(alertSettings).values({
      recipients: "",
      negativeThreshold: 20,
      urgentScoreThreshold: 3,
      alertOnNegativePeak: true,
      alertOnUrgent: true,
      dailyReportEnabled: true,
      dailyReportHour: 8,
    });
    const [created] = await db.select().from(alertSettings).limit(1);
    return created;
  }),

  /** Salva as configurações de alerta */
  saveSettings: publicProcedure
    .input(
      z.object({
        recipients: z.string(),
        negativeThreshold: z.number().min(1).max(100),
        urgentScoreThreshold: z.number().min(1).max(10),
        alertOnNegativePeak: z.boolean(),
        alertOnUrgent: z.boolean(),
        dailyReportEnabled: z.boolean(),
        dailyReportHour: z.number().min(0).max(23),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");
      const rows = await db.select().from(alertSettings).limit(1);
      if (rows.length > 0) {
        await db.update(alertSettings).set(input);
      } else {
        await db.insert(alertSettings).values(input);
      }
      return { success: true };
    }),

  /** Testa a conexão com o Resend enviando e-mail de teste */
  testEmail: publicProcedure
    .input(z.object({ to: z.string().email() }))
    .mutation(async ({ input }) => {
      const result = await sendNegativeAlert({
        to: [input.to],
        percentage: 25,
        count: 8,
        lastNews: {
          title: "Este é um e-mail de teste do Dra. Natasha Monitor 2026",
          source: "Sistema de Testes",
          url: undefined,
        },
        dashboardUrl: "https://natasha2026.manus.space",
      });
      if (result.error) throw new Error(result.error.message);
      return { success: true };
    }),

  /** Valida se a API Key do Resend está funcionando */
  validateKey: publicProcedure.query(async () => {
    const valid = await validateResendKey();
    return { valid };
  }),

  /** Envia relatório diário manualmente */
  sendTestDailyReport: publicProcedure
    .input(z.object({ to: z.string().email() }))
    .mutation(async ({ input }) => {
      const result = await sendDailyReport({
        to: [input.to],
        date: new Date().toLocaleDateString("pt-BR", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
        positivas: 34,
        neutras: 17,
        negativas: 8,
        total: 59,
        posChange: 12,
        negChange: 25,
        topNews: [
          { title: "Dra. Natasha apresenta propostas para saúde", source: "MiaiaNews", sentiment: "positiva" },
          { title: "Adversários criticam fala de Dra. Natasha", source: "Gazeta Digital", sentiment: "negativa" },
          { title: "Dra. Natasha participa de sabatina em TV local", source: "Olhar Direto", sentiment: "neutra" },
        ],
        dashboardUrl: "https://natasha2026.manus.space",
      });
      if (result.error) throw new Error(result.error.message);
      return { success: true };
    }),
});
