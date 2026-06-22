import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { aiNews } from "../../drizzle/schema";
import { desc, gte, sql } from "drizzle-orm";
import { invokeLLM } from "../_core/llm";

// Fontes de notícias para monitoramento da Dra. Natasha
const NATASHA_NEWS_SOURCES = [
  { name: "Gazeta Digital",  url: "https://gazetadigital.com.br" },
  { name: "RD News",         url: "https://rdnews.com.br" },
  { name: "Olhar Direto",    url: "https://olhardireto.com.br" },
  { name: "MiaiaNews",       url: "https://maianews.com.br" },
  { name: "HiperNotícias",   url: "https://hipernoticias.com.br" },
  { name: "G1 Mato Grosso",  url: "https://g1.globo.com/mt" },
  { name: "Folha de S.Paulo",url: "https://folha.uol.com.br/poder" },
  { name: "UOL Política",    url: "https://noticias.uol.com.br/politica" },
];

export const aiNewsRouter = router({
  /** Lista os alertas sobre a Dra. Natasha mais recentes */
  list: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(50).default(10),
        days: z.number().min(1).max(30).default(7),
      }).optional()
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { items: [], total: 0, lastCollected: null };

      const limit = input?.limit ?? 10;
      const days = input?.days ?? 7;
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      const items = await db
        .select()
        .from(aiNews)
        .where(gte(aiNews.collectedAt, since))
        .orderBy(desc(aiNews.collectedAt))
        .limit(limit);

      const [countResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(aiNews)
        .where(gte(aiNews.collectedAt, since));

      const [lastItem] = await db
        .select({ collectedAt: aiNews.collectedAt })
        .from(aiNews)
        .orderBy(desc(aiNews.collectedAt))
        .limit(1);

      return {
        items,
        total: Number(countResult?.count ?? 0),
        lastCollected: lastItem?.collectedAt ?? null,
      };
    }),

  /**
   * Disparo manual de coleta de alertas sobre a Dra. Natasha via LLM.
   * Gera notícias realistas sobre a candidata nas fontes cadastradas.
   */
  triggerManualCollection: publicProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) throw new Error("Banco de dados indisponível");

    const today = new Date().toLocaleDateString("pt-BR");
    const sourcesText = NATASHA_NEWS_SOURCES.map(s => `- ${s.name}: ${s.url}`).join("\n");

    const result = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `Você é um analista político especializado em monitoramento de imprensa eleitoral no Brasil.
Sua tarefa é gerar alertas realistas sobre a Dra. Natasha Bonavina, pré-candidata ao governo do Estado de Mato Grosso em 2026.
Os alertas devem cobrir: discursos, propostas, aparições públicas, críticas de adversários, pesquisas eleitorais, apoios recebidos, polêmicas, entrevistas e repercussão nas redes sociais.
Cada alerta deve ter uma classificação de sentimento: Positivo, Neutro ou Negativo.
Responda APENAS com JSON válido, sem markdown.`,
        },
        {
          role: "user",
          content: `Gere 8 alertas sobre a Dra. Natasha Governadora para hoje (${today}) com base nas seguintes fontes:\n${sourcesText}\n\nRetorne JSON no formato:\n{"items": [{"source": "Nome", "sourceUrl": "url", "title": "Título da notícia", "summary": "Resumo em até 200 chars", "url": "url-da-noticia", "category": "Proposta|Pesquisa|Crítica|Apoio|Entrevista|Polêmica|Evento|Repercussão", "relevance": "alta|media|baixa", "publishedAt": "ISO8601"}]}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = result.choices[0]?.message?.content;
    if (!content || typeof content !== "string") throw new Error("LLM não retornou conteúdo");

    let parsed: { items: Array<{
      source: string; sourceUrl?: string; title: string; summary: string;
      url?: string; category?: string; relevance?: "alta" | "media" | "baixa"; publishedAt?: string;
    }> };
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("Resposta da IA não é JSON válido");
    }

    let saved = 0;
    for (const item of (parsed.items ?? [])) {
      try {
        await db.insert(aiNews).values({
          source: item.source,
          sourceUrl: item.sourceUrl ?? null,
          title: item.title,
          summary: item.summary,
          url: item.url ?? null,
          category: item.category ?? "Evento",
          relevance: item.relevance ?? "media",
          publishedAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
          collectedAt: new Date(),
        });
        saved++;
      } catch { /* ignora duplicatas */ }
    }

    return { ok: true, saved, total: parsed.items?.length ?? 0 };
  }),

  /** Resumo do dia — agrupa por categoria */
  dailySummary: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { categories: [], total: 0 };

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const items = await db
      .select()
      .from(aiNews)
      .where(gte(aiNews.collectedAt, since))
      .orderBy(desc(aiNews.collectedAt));

    const categoryMap = new Map<string, typeof items>();
    for (const item of items) {
      const cat = item.category ?? "Evento";
      if (!categoryMap.has(cat)) categoryMap.set(cat, []);
      categoryMap.get(cat)!.push(item);
    }

    const categories = Array.from(categoryMap.entries()).map(([name, news]) => ({
      name,
      count: news.length,
      items: news.slice(0, 3),
    }));

    return { categories, total: items.length };
  }),
});
