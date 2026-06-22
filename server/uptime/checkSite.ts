export type CheckStatus = "up" | "down" | "slow";

export type SiteCheckResult = {
  status: CheckStatus;
  responseTimeMs: number;
  statusCode: number | null;
  errorMessage: string | null;
};

/** Verifica disponibilidade e tempo de resposta de uma URL. */
export async function checkSiteAvailability(
  url: string,
  slowThresholdMs: number,
  timeoutMs = 10000
): Promise<SiteCheckResult> {
  const start = Date.now();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { "User-Agent": "NatashaMonitor-Uptime/1.0" },
      redirect: "follow",
    });

    clearTimeout(timer);
    const responseTimeMs = Date.now() - start;

    if (!response.ok) {
      return {
        status: "down",
        responseTimeMs,
        statusCode: response.status,
        errorMessage: `HTTP ${response.status}`,
      };
    }

    if (responseTimeMs > slowThresholdMs) {
      return {
        status: "slow",
        responseTimeMs,
        statusCode: response.status,
        errorMessage: null,
      };
    }

    return {
      status: "up",
      responseTimeMs,
      statusCode: response.status,
      errorMessage: null,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Timeout — site não respondeu a tempo"
          : err.message
        : String(err);

    return {
      status: "down",
      responseTimeMs: Date.now() - start,
      statusCode: null,
      errorMessage: message,
    };
  }
}

/** Calcula percentual de uptime a partir de verificações. */
export function calcUptimePercent(
  checks: Array<{ status: CheckStatus }>
): number {
  if (checks.length === 0) return 100;
  const upCount = checks.filter((c) => c.status === "up" || c.status === "slow").length;
  return Math.round((upCount / checks.length) * 1000) / 10;
}

/** Calcula tempo médio de resposta em ms. */
export function calcAvgResponseTime(
  checks: Array<{ responseTimeMs: number }>
): number {
  if (checks.length === 0) return 0;
  const total = checks.reduce((sum, c) => sum + c.responseTimeMs, 0);
  return Math.round(total / checks.length);
}
