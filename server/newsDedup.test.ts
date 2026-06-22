import { describe, expect, it } from "vitest";
import {
  dedupeNewsRows,
  getNewsDedupKey,
  normalizeNewsTitle,
  normalizeNewsUrl,
} from "@shared/newsDedup";

describe("normalizeNewsTitle", () => {
  it("ignora diferenças de acentuação e pontuação", () => {
    expect(normalizeNewsTitle("Dra. Natasha anuncia proposta!")).toBe(
      normalizeNewsTitle("Dra Natasha anuncia proposta")
    );
  });
});

describe("normalizeNewsUrl", () => {
  it("normaliza www, barra final e parâmetros de rastreamento", () => {
    const a = normalizeNewsUrl("https://www.exemplo.com.br/noticia?utm_source=x");
    const b = normalizeNewsUrl("http://exemplo.com.br/noticia/");
    expect(a).toBe(b);
  });
});

describe("getNewsDedupKey", () => {
  it("prioriza URL sobre título", () => {
    const key = getNewsDedupKey("Título A", "https://site.com/noticia");
    expect(key).toMatch(/^url:/);
  });
});

describe("dedupeNewsRows", () => {
  it("remove duplicatas por URL e por título", () => {
    const rows = [
      { id: 1, title: "Notícia X", url: "https://site.com/a" },
      { id: 2, title: "Notícia X (cópia)", url: "https://site.com/a/" },
      { id: 3, title: "Outra notícia", url: null },
      { id: 4, title: "Outra notícia", url: null },
    ];

    const deduped = dedupeNewsRows(rows);
    expect(deduped).toHaveLength(2);
    expect(deduped.map((r) => r.id)).toEqual([1, 3]);
  });
});
