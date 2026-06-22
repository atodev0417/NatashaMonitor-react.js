/**
 * Página de Monitoramento de Disponibilidade do Site
 * Configurações, histórico e verificação manual
 */

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import UptimeMonitorSection from "@/components/UptimeMonitorSection";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Activity, Save, Shield } from "lucide-react";

export default function SiteMonitor() {
  const { data: settings, isLoading } = trpc.uptime.getSettings.useQuery();
  const utils = trpc.useUtils();

  const [form, setForm] = useState({
    monitorUrl: "",
    enabled: true,
    slowThresholdMs: 3000,
    alertOnDown: true,
    alertOnSlow: false,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        monitorUrl: settings.monitorUrl,
        enabled: settings.enabled,
        slowThresholdMs: settings.slowThresholdMs,
        alertOnDown: settings.alertOnDown,
        alertOnSlow: settings.alertOnSlow,
      });
    }
  }, [settings]);

  const saveMutation = trpc.uptime.saveSettings.useMutation({
    onSuccess: () => {
      toast.success("Configurações de monitoramento salvas!");
      utils.uptime.getSettings.invalidate();
      utils.uptime.dashboard.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.monitorUrl) {
      toast.error("Informe a URL do site a monitorar.");
      return;
    }
    saveMutation.mutate(form);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="monitoramento" />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Activity size={22} className="text-blue-700" />
            Monitoramento de Disponibilidade
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Acompanhe se o site está online e monitore o tempo de resposta. Alertas por e-mail usam os destinatários
            configurados em Alertas.
          </p>
        </div>

        <main className="flex-1 overflow-y-auto p-8 space-y-8 max-w-5xl">
          <UptimeMonitorSection />

          <form
            onSubmit={handleSave}
            className="bg-white border border-gray-200 rounded-lg p-6 space-y-5"
          >
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide flex items-center gap-2">
              <Shield size={16} />
              Configurações
            </h2>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">URL do site *</label>
              <input
                type="url"
                value={form.monitorUrl}
                onChange={(e) => setForm({ ...form, monitorUrl: e.target.value })}
                placeholder="https://seu-dominio.com/"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <p className="text-xs text-gray-400 mt-1">
                Endpoint de health check público: <code className="bg-gray-100 px-1 rounded">/api/health</code>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Limite de lentidão (ms)
              </label>
              <input
                type="number"
                min={500}
                max={60000}
                step={100}
                value={form.slowThresholdMs}
                onChange={(e) => setForm({ ...form, slowThresholdMs: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Monitoramento automático ativo (via cron)</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.alertOnDown}
                  onChange={(e) => setForm({ ...form, alertOnDown: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Enviar e-mail quando o site ficar offline</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.alertOnSlow}
                  onChange={(e) => setForm({ ...form, alertOnSlow: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Enviar e-mail quando o site estiver lento</span>
              </label>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-xs text-blue-800">
              <p className="font-semibold mb-1">Cron automático (Heartbeat)</p>
              <p>
                Configure um job apontando para{" "}
                <code className="bg-white px-1 rounded">POST /api/scheduled/uptime-check</code> a cada 5 minutos
                (cron: <code className="bg-white px-1 rounded">0 */5 * * * *</code>).
              </p>
            </div>

            <button
              type="submit"
              disabled={saveMutation.isPending || isLoading}
              className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-6 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
            >
              <Save size={16} />
              Salvar configurações
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}
