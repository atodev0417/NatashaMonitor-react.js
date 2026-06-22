/**
 * Página de Adição Manual de Notícias
 * Permite inserir notícias manualmente; o Gemini analisa o sentimento automaticamente
 */

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Sidebar from "@/components/Sidebar";
import { FileText, Plus, Sparkles, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function AddNews() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState({
    portalId: "",
    title: "",
    summary: "",
    url: "",
    publishedAt: new Date().toISOString().slice(0, 16),
  });
  const [result, setResult] = useState<{ sentiment: string; reason: string } | null>(null);

  const { data: portals = [] } = trpc.portals.list.useQuery();
  const utils = trpc.useUtils();

  const createMutation = trpc.news.create.useMutation({
    onSuccess: (data) => {
      setResult({ sentiment: data.sentiment, reason: data.reason ?? "" });
      utils.news.list.invalidate();
      toast.success("Notícia adicionada e analisada pela IA!");
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.portalId || !form.title) {
      toast.error("Selecione o portal e informe o título.");
      return;
    }
    setResult(null);
    createMutation.mutate({
      portalId: Number(form.portalId),
      title: form.title,
      summary: form.summary || undefined,
      url: form.url || undefined,
      publishedAt: form.publishedAt || undefined,
    });
  };

  const sentimentColors: Record<string, string> = {
    positiva: "bg-green-100 text-green-800 border-green-300",
    neutra: "bg-yellow-100 text-yellow-800 border-yellow-300",
    negativa: "bg-red-100 text-red-800 border-red-300",
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="noticias24h" />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <h1 className="text-xl font-bold text-gray-900">Adicionar Notícia</h1>
          <p className="text-sm text-gray-500">
            Insira uma notícia manualmente. O Google Gemini irá classificar o sentimento automaticamente.
          </p>
        </div>

        <main className="flex-1 overflow-y-auto p-8 max-w-3xl">
          <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-lg p-6 space-y-5">
            {/* Portal */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Portal de Origem *
              </label>
              {portals.length === 0 ? (
                <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded p-3">
                  Nenhum portal cadastrado.{" "}
                  <a href="/fontes" className="underline font-semibold">
                    Cadastre um portal primeiro.
                  </a>
                </p>
              ) : (
                <select
                  value={form.portalId}
                  onChange={(e) => setForm({ ...form, portalId: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Selecione o portal...</option>
                  {portals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Título */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Título da Notícia *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex: Dra. Natasha apresenta propostas para saúde em Cuiabá"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Resumo */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Resumo / Trecho da Notícia
              </label>
              <textarea
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Cole aqui um trecho ou resumo da notícia para melhorar a análise de sentimento..."
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {/* URL */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                URL da Notícia
              </label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://gazetadigital.com.br/noticia/..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Data/Hora */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Data e Hora de Publicação
              </label>
              <input
                type="datetime-local"
                value={form.publishedAt}
                onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Resultado da análise */}
            {result && (
              <div className={`border rounded-lg p-4 ${sentimentColors[result.sentiment]}`}>
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle size={16} />
                  <span className="font-semibold text-sm capitalize">
                    Sentimento: {result.sentiment}
                  </span>
                </div>
                <p className="text-xs">{result.reason}</p>
              </div>
            )}

            {/* Botões */}
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={createMutation.isPending || portals.length === 0}
                className="flex-1 bg-blue-700 hover:bg-blue-800 text-white py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {createMutation.isPending ? (
                  <>
                    <Sparkles size={16} className="animate-pulse" />
                    Analisando com IA...
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Adicionar e Analisar
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Voltar
              </button>
            </div>
          </form>

          {/* Dica */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
            <Sparkles size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-blue-900">Análise por Inteligência Artificial</p>
              <p className="text-xs text-blue-700 mt-1">
                O Google Gemini analisa o título e o resumo da notícia para determinar se o conteúdo é{" "}
                <strong>Positivo</strong>, <strong>Neutro</strong> ou <strong>Negativo</strong> em relação
                à candidatura da Dra. Natasha à governadora de Mato Grosso.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
