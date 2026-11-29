import { getApiBaseUrl } from "@/helpers/apiBaseUrl";

export interface BuildInfo {
  commit: string;
  builtAt: string | null;
}

const ANDROID_RUNS_URL =
  "https://api.github.com/repos/saneag/belot/actions/workflows/android-apk.yml/runs?status=success&per_page=1";

export function formatLocalDateTime(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function shortSha(sha: string | null | undefined): string {
  return sha ? sha.slice(0, 7) : "unknown";
}

export function getWebBuildInfo(): BuildInfo {
  return {
    commit: import.meta.env.VITE_APP_COMMIT || "unknown",
    builtAt: import.meta.env.VITE_APP_BUILT_AT || null,
  };
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

export async function fetchApiBuildInfo(): Promise<BuildInfo> {
  const data = (await fetchJson(`${getApiBaseUrl()}/version`)) as {
    commit?: string;
    builtAt?: string | null;
  };
  return { commit: data.commit || "unknown", builtAt: data.builtAt ?? null };
}

export async function fetchAndroidBuildInfo(): Promise<BuildInfo> {
  const data = (await fetchJson(ANDROID_RUNS_URL)) as {
    workflow_runs?: { head_sha?: string; updated_at?: string }[];
  };
  const run = data.workflow_runs?.[0];
  if (!run?.updated_at) throw new Error("No successful Android build found");
  return { commit: run.head_sha ?? "unknown", builtAt: run.updated_at };
}
