/**
 * Página de Configurações de Alertas por E-mail
 * Permite configurar destinatários, gatilhos e horário do relatório diário
 */

import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Mail, Bell, Clock, Send, CheckCircle, AlertTriangle } from "lucide-react";

export default function AlertSettings() {
  const { data: settings, isLoading } = trpc.alerts.getSettings.useQuery();
  const utils = trpc.useUtils();

  const [form, setForm] = useState({
    recipients: "",
    negativeThreshold: 20,
    urgentScoreThreshold: 3,
    alertOnNegativePeak: true,
    alertOnUrgent: true,
    dailyReportEnabled: true,
    dailyReportHour: 8,
  });

  const [testEmail, setTestEmail] = useState("");
  const [testType, setTestType] = useState<"alert" | "report">("alert");

  useEffect(() => {
    if (settings) {
      setForm({
        recipients: settings.recipients ?? "",
        negativeThreshold: settings.negativeThreshold ?? 20,
        urgentScoreThreshold: settings.urgentScoreThreshold ?? 3,
        alertOnNegativePeak: settings.alertOnNegativePeak ?? true,
        alertOnUrgent: settings.alertOnUrgent ?? true,
        dailyReportEnabled: settings.dailyReportEnabled ?? true,
        dailyReportHour: settings.dailyReportHour ?? 8,
      });
    }
  }, [settings]);

  const saveMutation = trpc.alerts.saveSettings.useMutation({
    onSuccess: () => {
      toast.success("Configurações salvas com sucesso!");
      utils.alerts.getSettings.invalidate();
    },
    onError: (e) => toast.error("Erro ao salvar: " + e.message),
  });

  const testAlertMutation = trpc.alerts.testEmail.useMutation({
    onSuccess: () => toast.success("E-mail de teste enviado! Verifique sua caixa de entrada."),
    onError: (e) => toast.error("Erro ao enviar: " + e.message),
  });

  const testReportMutation = trpc.alerts.sendTestDailyReport.useMutation({
    onSuccess: () => toast.success("Relatório de teste enviado! Verifique sua caixa de entrada."),
    onError: (e) => toast.error("Erro ao enviar: " + e.message),
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  const handleTest = () => {
    if (!testEmail) { toast.error("Informe um e-mail para o teste."); return; }
    if (testType === "alert") {
      testAlertMutation.mutate({ to: testEmail });
    } else {
      testReportMutation.mutate({ to: testEmail });
    }
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);

  if (isLoading) {
    return (
      <div className="flex h-screen bg-gray-50">
        <Sidebar activeItem="configuracoes" />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="configuracoes" />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Bell size={20} className="text-blue-700" />
            Configurações de Alertas por E-mail
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Configure os destinatários e as regras de disparo de alertas automáticos.
          </p>
        </div>

        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-2xl space-y-6">

            {/* Formulário de configurações */}
            <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              {/* Destinatários */}
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <Mail size={18} className="text-blue-700" />
                  <h2 className="font-semibold text-gray-900">Destinatários</h2>
                </div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  E-mails para receber alertas (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={form.recipients}
                  onChange={(e) => setForm({ ...form, recipients: e.target.value })}
                  placeholder="equipe@natasha2026.com.br, coordenador@natasha2026.com.br"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Todos os alertas e relatórios serão enviados para estes endereços.
                </p>
              </div>

              {/* Alertas de pico negativo */}
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle size={18} className="text-red-600" />
                  <h2 className="font-semibold text-gray-900">Alertas de Menções Negativas</h2>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Alerta de pico negativo</p>
                    <p className="text-xs text-gray-400">Envia e-mail quando menções negativas aumentam acima do limite</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, alertOnNegativePeak: !form.alertOnNegativePeak })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.alertOnNegativePeak ? "bg-blue-700" : "bg-gray-300"}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.alertOnNegativePeak ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>

                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Limite de variação para disparo (%)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="5"
                    value={form.negativeThreshold}
                    onChange={(e) => setForm({ ...form, negativeThreshold: Number(e.target.value) })}
                    className="flex-1"
                    disabled={!form.alertOnNegativePeak}
                  />
                  <span className="text-sm font-bold text-red-600 w-12 text-right">+{form.negativeThreshold}%</span>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Alerta urgente (notícia muito negativa)</p>
                    <p className="text-xs text-gray-400">Envia e-mail imediato quando score ≤ {form.urgentScoreThreshold}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, alertOnUrgent: !form.alertOnUrgent })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.alertOnUrgent ? "bg-red-600" : "bg-gray-300"}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.alertOnUrgent ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>
              </div>

              {/* Relatório diário */}
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <Clock size={18} className="text-blue-700" />
                  <h2 className="font-semibold text-gray-900">Relatório Diário</h2>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Enviar relatório diário</p>
                    <p className="text-xs text-gray-400">Resumo completo das menções do dia anterior</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, dailyReportEnabled: !form.dailyReportEnabled })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.dailyReportEnabled ? "bg-blue-700" : "bg-gray-300"}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.dailyReportEnabled ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>

                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Horário de envio (horário de Cuiabá, UTC-4)
                </label>
                <select
                  value={form.dailyReportHour}
                  onChange={(e) => setForm({ ...form, dailyReportHour: Number(e.target.value) })}
                  disabled={!form.dailyReportEnabled}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  {hours.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00 — {h < 12 ? "manhã" : h < 18 ? "tarde" : "noite"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Botão salvar */}
              <div className="p-6">
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="w-full bg-blue-900 text-white py-3 rounded-lg font-semibold text-sm hover:bg-blue-800 transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <CheckCircle size={16} />
                  {saveMutation.isPending ? "Salvando..." : "Salvar Configurações"}
                </button>
              </div>
            </form>

            {/* Teste de e-mail */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <Send size={18} className="text-green-600" />
                <h2 className="font-semibold text-gray-900">Testar Envio de E-mail</h2>
              </div>
              <p className="text-xs text-gray-500 mb-4">
                Envie um e-mail de teste para verificar se a integração com o Resend está funcionando corretamente.
              </p>

              <div className="flex gap-3 mb-3">
                <button
                  type="button"
                  onClick={() => setTestType("alert")}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition ${testType === "alert" ? "bg-red-50 border-red-300 text-red-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
                >
                  ⚠️ Alerta Negativo
                </button>
                <button
                  type="button"
                  onClick={() => setTestType("report")}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition ${testType === "report" ? "bg-blue-50 border-blue-300 text-blue-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
                >
                  📊 Relatório Diário
                </button>
              </div>

              <div className="flex gap-3">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testAlertMutation.isPending || testReportMutation.isPending}
                  className="bg-green-700 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-green-800 transition disabled:opacity-60 flex items-center gap-2"
                >
                  <Send size={14} />
                  {testAlertMutation.isPending || testReportMutation.isPending ? "Enviando..." : "Enviar Teste"}
                </button>
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}
