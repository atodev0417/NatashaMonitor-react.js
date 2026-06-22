/**
 * Serviço de E-mail — Dra. Natasha Monitor 2026
 * Usa Resend para envio de alertas e relatórios automáticos
 */

import { Resend } from "resend";

let resendClient: Resend | null = null;

function getResend(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('Missing API key. Pass it to the constructor `new Resend("re_123")`');
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

// Remetente padrão — em produção, use um domínio verificado no Resend
// Para testes, o Resend permite usar onboarding@resend.dev
const FROM = "Dra. Natasha Monitor 2026 <onboarding@resend.dev>";

/** Valida a conexão com o Resend */
export async function validateResendKey(): Promise<boolean> {
  try {
    const result = await getResend().emails.send({
      from: FROM,
      to: ["delivered@resend.dev"], // endereço de teste do Resend
      subject: "Dra. Natasha Monitor — Teste de conexão",
      html: "<p>Conexão com Resend validada com sucesso.</p>",
    });
    return !result.error;
  } catch {
    return false;
  }
}

/** Template HTML para alertas de menções negativas */
function alertNegativeTemplate(data: {
  percentage: number;
  count: number;
  lastNews: { title: string; source: string; url?: string };
  dashboardUrl: string;
}): string {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr><td style="background:#1e3a8a;padding:24px 32px;">
          <table width="100%"><tr>
            <td><span style="color:#fff;font-size:20px;font-weight:bold;">NATASHA MONITOR 2026</span></td>
            <td align="right"><span style="background:#ef4444;color:#fff;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:bold;">⚠️ ALERTA</span></td>
          </tr></table>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:32px;">
          <h2 style="color:#dc2626;margin:0 0 8px;">Aumento de Menções Negativas</h2>
          <p style="color:#6b7280;margin:0 0 24px;font-size:14px;">Detectamos uma variação significativa no monitoramento da Dra. Natasha.</p>
          <!-- Stats -->
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;margin-bottom:24px;">
            <tr><td style="padding:20px;">
              <p style="margin:0;color:#991b1b;font-size:32px;font-weight:bold;">+${data.percentage}%</p>
              <p style="margin:4px 0 0;color:#dc2626;font-size:14px;">${data.count} menções negativas nas últimas 24 horas</p>
            </td></tr>
          </table>
          <!-- Last news -->
          <p style="color:#374151;font-size:14px;font-weight:bold;margin:0 0 8px;">📰 Última notícia negativa:</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-left:4px solid #dc2626;border-radius:4px;margin-bottom:24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0;color:#111827;font-size:15px;font-weight:600;">${data.lastNews.title}</p>
              <p style="margin:4px 0 0;color:#6b7280;font-size:13px;">Fonte: ${data.lastNews.source}</p>
              ${data.lastNews.url ? `<a href="${data.lastNews.url}" style="color:#1e3a8a;font-size:13px;">Ver matéria →</a>` : ""}
            </td></tr>
          </table>
          <!-- CTA -->
          <table width="100%"><tr><td align="center">
            <a href="${data.dashboardUrl}" style="background:#1e3a8a;color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;display:inline-block;">Acessar Painel de Monitoramento</a>
          </td></tr></table>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;text-align:center;">Dra. Natasha Monitor 2026 — Monitoramento inteligente da imprensa de Mato Grosso<br>Criado por Antonio Carlos Candia Junior.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Template HTML para relatório diário */
function dailyReportTemplate(data: {
  date: string;
  positivas: number;
  neutras: number;
  negativas: number;
  total: number;
  posChange: number;
  negChange: number;
  topNews: Array<{ title: string; source: string; sentiment: string; url?: string }>;
  dashboardUrl: string;
}): string {
  const posColor = data.posChange >= 0 ? "#16a34a" : "#dc2626";
  const negColor = data.negChange > 0 ? "#dc2626" : "#16a34a";
  const posSign = data.posChange >= 0 ? "+" : "";
  const negSign = data.negChange >= 0 ? "+" : "";

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr><td style="background:#1e3a8a;padding:24px 32px;">
          <table width="100%"><tr>
            <td><span style="color:#fff;font-size:20px;font-weight:bold;">NATASHA MONITOR 2026</span></td>
            <td align="right"><span style="background:#3b82f6;color:#fff;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:bold;">📊 RELATÓRIO DIÁRIO</span></td>
          </tr></table>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:32px;">
          <h2 style="color:#1e3a8a;margin:0 0 4px;">Resumo do Dia</h2>
          <p style="color:#6b7280;margin:0 0 24px;font-size:14px;">${data.date}</p>
          <!-- Stats Grid -->
          <table width="100%" cellpadding="8" cellspacing="0" style="margin-bottom:24px;">
            <tr>
              <td width="25%" style="background:#f0fdf4;border-radius:8px;text-align:center;padding:16px;">
                <p style="margin:0;font-size:28px;font-weight:bold;color:#16a34a;">${data.positivas}</p>
                <p style="margin:4px 0 0;font-size:11px;color:#6b7280;">POSITIVAS</p>
                <p style="margin:2px 0 0;font-size:12px;color:${posColor};">${posSign}${data.posChange}%</p>
              </td>
              <td width="4%"></td>
              <td width="25%" style="background:#fefce8;border-radius:8px;text-align:center;padding:16px;">
                <p style="margin:0;font-size:28px;font-weight:bold;color:#ca8a04;">${data.neutras}</p>
                <p style="margin:4px 0 0;font-size:11px;color:#6b7280;">NEUTRAS</p>
              </td>
              <td width="4%"></td>
              <td width="25%" style="background:#fef2f2;border-radius:8px;text-align:center;padding:16px;">
                <p style="margin:0;font-size:28px;font-weight:bold;color:#dc2626;">${data.negativas}</p>
                <p style="margin:4px 0 0;font-size:11px;color:#6b7280;">NEGATIVAS</p>
                <p style="margin:2px 0 0;font-size:12px;color:${negColor};">${negSign}${data.negChange}%</p>
              </td>
              <td width="4%"></td>
              <td width="13%" style="background:#eff6ff;border-radius:8px;text-align:center;padding:16px;">
                <p style="margin:0;font-size:28px;font-weight:bold;color:#1e3a8a;">${data.total}</p>
                <p style="margin:4px 0 0;font-size:11px;color:#6b7280;">TOTAL</p>
              </td>
            </tr>
          </table>
          <!-- Top News -->
          <p style="color:#374151;font-size:14px;font-weight:bold;margin:0 0 12px;">📰 Principais notícias do dia:</p>
          ${data.topNews.map(n => {
            const bg = n.sentiment === "positiva" ? "#f0fdf4" : n.sentiment === "negativa" ? "#fef2f2" : "#fefce8";
            const badge = n.sentiment === "positiva" ? "#16a34a" : n.sentiment === "negativa" ? "#dc2626" : "#ca8a04";
            const label = n.sentiment === "positiva" ? "Positiva" : n.sentiment === "negativa" ? "Negativa" : "Neutra";
            return `
          <table width="100%" cellpadding="0" cellspacing="0" style="background:${bg};border-radius:6px;margin-bottom:8px;">
            <tr><td style="padding:12px 16px;">
              <table width="100%"><tr>
                <td><p style="margin:0;color:#111827;font-size:13px;font-weight:600;">${n.title}</p>
                <p style="margin:2px 0 0;color:#6b7280;font-size:12px;">${n.source}</p></td>
                <td align="right" valign="top"><span style="background:${badge};color:#fff;padding:2px 8px;border-radius:12px;font-size:11px;">${label}</span></td>
              </tr></table>
            </td></tr>
          </table>`;
          }).join("")}
          <!-- CTA -->
          <table width="100%" style="margin-top:24px;"><tr><td align="center">
            <a href="${data.dashboardUrl}" style="background:#1e3a8a;color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;display:inline-block;">Ver Painel Completo</a>
          </td></tr></table>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;text-align:center;">Dra. Natasha Monitor 2026 — Monitoramento inteligente da imprensa de Mato Grosso<br>Criado por Antonio Carlos Candia Junior.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Envia alerta de menções negativas */
export async function sendNegativeAlert(params: {
  to: string[];
  percentage: number;
  count: number;
  lastNews: { title: string; source: string; url?: string };
  dashboardUrl: string;
}) {
  return getResend().emails.send({
    from: FROM,
    to: params.to,
    subject: `⚠️ Alerta — Aumento de ${params.percentage}% nas menções negativas`,
    html: alertNegativeTemplate(params),
  });
}

/** Envia relatório diário */
export async function sendDailyReport(params: {
  to: string[];
  date: string;
  positivas: number;
  neutras: number;
  negativas: number;
  total: number;
  posChange: number;
  negChange: number;
  topNews: Array<{ title: string; source: string; sentiment: string; url?: string }>;
  dashboardUrl: string;
}) {
  return getResend().emails.send({
    from: FROM,
    to: params.to,
    subject: `📊 Relatório Diário — Dra. Natasha Monitor 2026 — ${params.date}`,
    html: dailyReportTemplate(params),
  });
}

/** Envia alerta de notícia muito negativa (score ≤ 3) */
export async function sendUrgentAlert(params: {
  to: string[];
  title: string;
  source: string;
  reason: string;
  url?: string;
  dashboardUrl: string;
}) {
  return getResend().emails.send({
    from: FROM,
    to: params.to,
    subject: `🚨 Urgente — Notícia muito negativa detectada: ${params.source}`,
    html: `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;">
        <tr><td style="background:#991b1b;padding:24px 32px;">
          <span style="color:#fff;font-size:20px;font-weight:bold;">🚨 ALERTA URGENTE — NATASHA MONITOR 2026</span>
        </td></tr>
        <tr><td style="padding:32px;">
          <h2 style="color:#991b1b;margin:0 0 16px;">Notícia Muito Negativa Detectada</h2>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border-left:4px solid #dc2626;border-radius:4px;margin-bottom:24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0;color:#111827;font-size:15px;font-weight:600;">${params.title}</p>
              <p style="margin:4px 0;color:#6b7280;font-size:13px;">Fonte: ${params.source}</p>
              <p style="margin:4px 0 0;color:#dc2626;font-size:13px;">Análise IA: ${params.reason}</p>
              ${params.url ? `<a href="${params.url}" style="color:#1e3a8a;font-size:13px;margin-top:8px;display:block;">Ver matéria completa →</a>` : ""}
            </td></tr>
          </table>
          <table width="100%"><tr><td align="center">
            <a href="${params.dashboardUrl}" style="background:#1e3a8a;color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;display:inline-block;">Acessar Painel</a>
          </td></tr></table>
        </td></tr>
        <tr><td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;text-align:center;">Dra. Natasha Monitor 2026 — Criado por Antonio Carlos Candia Junior.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  });
}

/** Envia alerta de indisponibilidade ou lentidão do site */
export async function sendUptimeAlert(params: {
  to: string[];
  status: "down" | "slow";
  url: string;
  responseTimeMs: number;
  statusCode: number | null;
  errorMessage: string | null;
  dashboardUrl: string;
}) {
  const isDown = params.status === "down";
  const subject = isDown
    ? `🔴 Site offline — Natasha Monitor indisponível`
    : `🟡 Site lento — Tempo de resposta elevado`;
  const headerColor = isDown ? "#991b1b" : "#b45309";
  const label = isDown ? "OFFLINE" : "LENTO";

  return getResend().emails.send({
    from: FROM,
    to: params.to,
    subject,
    html: `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;">
        <tr><td style="background:${headerColor};padding:24px 32px;">
          <span style="color:#fff;font-size:20px;font-weight:bold;">${label} — MONITORAMENTO DE SITE</span>
        </td></tr>
        <tr><td style="padding:32px;">
          <h2 style="color:${headerColor};margin:0 0 16px;">${isDown ? "Site indisponível" : "Desempenho degradado"}</h2>
          <p style="color:#374151;font-size:14px;margin:0 0 8px;"><strong>URL:</strong> ${params.url}</p>
          <p style="color:#374151;font-size:14px;margin:0 0 8px;"><strong>Tempo de resposta:</strong> ${params.responseTimeMs} ms</p>
          ${params.statusCode ? `<p style="color:#374151;font-size:14px;margin:0 0 8px;"><strong>HTTP:</strong> ${params.statusCode}</p>` : ""}
          ${params.errorMessage ? `<p style="color:#dc2626;font-size:14px;margin:0 0 16px;"><strong>Erro:</strong> ${params.errorMessage}</p>` : ""}
          <table width="100%"><tr><td align="center">
            <a href="${params.dashboardUrl}/configuracoes/monitoramento" style="background:#1e3a8a;color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;display:inline-block;">Ver Monitoramento</a>
          </td></tr></table>
        </td></tr>
        <tr><td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;text-align:center;">Dra. Natasha Monitor 2026 — Monitoramento de disponibilidade</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  });
}
