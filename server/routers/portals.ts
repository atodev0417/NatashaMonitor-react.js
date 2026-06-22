import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { portals } from "../../drizzle/schema";
import { eq, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const portalsRouter = router({
  /**
   * Lista portais visíveis ao usuário atual:
   * - Portais públicos (isPublic = true) → visíveis para TODOS
   * - Portais privados → visíveis apenas para o autor ou admin
   */
  list: publicProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];

    const user = ctx.user;

    // Admin vê todos os portais
    if (user?.role === "admin") {
      return db.select().from(portals).orderBy(portals.createdAt);
    }

    // Usuário autenticado vê portais públicos + seus próprios portais privados
    if (user?.openId) {
      return db
        .select()
        .from(portals)
        .where(or(eq(portals.isPublic, true), eq(portals.createdBy, user.openId)))
        .orderBy(portals.createdAt);
    }

    // Usuário não autenticado vê apenas portais públicos
    return db
      .select()
      .from(portals)
      .where(eq(portals.isPublic, true))
      .orderBy(portals.createdAt);
  }),

  /**
   * Cria um novo portal.
   * Qualquer usuário autenticado pode criar portais.
   * O portal é marcado como público por padrão.
   * Apenas admins podem criar portais privados (isPublic = false).
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1, "Nome obrigatório"),
        url: z.string().url("URL inválida"),
        isPublic: z.boolean().default(true),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      // Apenas admins podem criar portais privados
      const isPublicFinal = ctx.user.role === "admin" ? input.isPublic : true;

      await db.insert(portals).values({
        name: input.name,
        url: input.url,
        active: true,
        isPublic: isPublicFinal,
        createdBy: ctx.user.openId,
        authorName: ctx.user.name ?? "Usuário",
      });
      return { success: true };
    }),

  /**
   * Atualiza um portal existente.
   * - Admin pode editar qualquer portal
   * - Usuário comum pode editar apenas seus próprios portais
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        url: z.string().url().optional(),
        active: z.boolean().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      // Verifica se o usuário tem permissão para editar
      if (ctx.user.role !== "admin") {
        const [portal] = await db
          .select()
          .from(portals)
          .where(eq(portals.id, input.id))
          .limit(1);

        if (!portal) throw new TRPCError({ code: "NOT_FOUND", message: "Portal não encontrado" });
        if (portal.createdBy !== ctx.user.openId) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para editar este portal" });
        }
        // Usuário comum não pode tornar portal privado
        delete input.isPublic;
      }

      const { id, ...data } = input;
      await db.update(portals).set(data).where(eq(portals.id, id));
      return { success: true };
    }),

  /**
   * Remove um portal.
   * - Admin pode remover qualquer portal
   * - Usuário comum pode remover apenas seus próprios portais
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      if (ctx.user.role !== "admin") {
        const [portal] = await db
          .select()
          .from(portals)
          .where(eq(portals.id, input.id))
          .limit(1);

        if (!portal) throw new TRPCError({ code: "NOT_FOUND", message: "Portal não encontrado" });
        if (portal.createdBy !== ctx.user.openId) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para remover este portal" });
        }
      }

      await db.delete(portals).where(eq(portals.id, input.id));
      return { success: true };
    }),
});
