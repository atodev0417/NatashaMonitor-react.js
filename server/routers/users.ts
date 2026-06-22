import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { users, news, portals } from "../../drizzle/schema";
import { eq, desc, count, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

/** Middleware que garante que apenas admins acessem o router */
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito a administradores." });
  }
  return next({ ctx });
});

export const usersRouter = router({
  /**
   * Lista todos os usuários com contadores de atividade.
   * Apenas admins podem acessar.
   */
  list: adminProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];

    const allUsers = await db
      .select()
      .from(users)
      .orderBy(desc(users.lastSignedIn));

    // Conta portais por usuário
    const portalCounts = await db
      .select({
        createdBy: portals.createdBy,
        total: count(portals.id),
      })
      .from(portals)
      .groupBy(portals.createdBy);

    const portalMap = new Map(
      portalCounts.map((p) => [p.createdBy, Number(p.total)])
    );

    return allUsers.map((u) => ({
      ...u,
      portalsAdded: portalMap.get(u.openId) ?? 0,
      // Não expõe o openId completo para segurança
      openIdShort: u.openId.slice(0, 8) + "...",
    }));
  }),

  /**
   * Retorna estatísticas gerais de usuários.
   */
  stats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { total: 0, admins: 0, regular: 0 };

    const [result] = await db
      .select({
        total: count(users.id),
        admins: sql<number>`SUM(CASE WHEN ${users.role} = 'admin' THEN 1 ELSE 0 END)`,
        regular: sql<number>`SUM(CASE WHEN ${users.role} = 'user' THEN 1 ELSE 0 END)`,
      })
      .from(users);

    return {
      total: Number(result?.total ?? 0),
      admins: Number(result?.admins ?? 0),
      regular: Number(result?.regular ?? 0),
    };
  }),

  /**
   * Promove ou rebaixa o role de um usuário.
   * Admin não pode alterar o próprio role.
   */
  setRole: adminProcedure
    .input(
      z.object({
        userId: z.number(),
        role: z.enum(["user", "admin"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      // Impede que o admin altere o próprio role
      const [target] = await db
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Usuário não encontrado" });

      if (target.openId === ctx.user.openId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Você não pode alterar o seu próprio nível de acesso.",
        });
      }

      await db
        .update(users)
        .set({ role: input.role })
        .where(eq(users.id, input.userId));

      return { success: true, newRole: input.role };
    }),

  /**
   * Remove um usuário do sistema.
   * Admin não pode remover a si mesmo.
   */
  remove: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      const [target] = await db
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Usuário não encontrado" });

      if (target.openId === ctx.user.openId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Você não pode remover sua própria conta.",
        });
      }

      await db.delete(users).where(eq(users.id, input.userId));
      return { success: true };
    }),
});
