interface ToggleCtrlResponse {
  flags?: Record<string, unknown>;
}

const refreshIntervalMs = 90_000;
const failureRetryMs = 5_000;

let snapshot: Record<string, boolean> = {};
let expiresAt = 0;
let pending: Promise<Record<string, boolean>> | undefined;

async function readToggleCtrl(): Promise<Record<string, boolean>> {
  const baseUrl = process.env.TOGGLE_CTRL_API_URL?.replace(/\/$/, "");
  const key = process.env.TOGGLE_CTRL_SERVER_KEY;
  if (!baseUrl || !key?.startsWith("tc_server_")) return {};

  const response = await fetch(`${baseUrl}/sdk/v1/flags`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ user: { key: "belot" } }),
    redirect: "error",
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error(`Toggle Ctrl returned HTTP ${response.status}`);

  const { flags } = (await response.json()) as ToggleCtrlResponse;
  if (!flags || typeof flags !== "object" || Array.isArray(flags)) {
    throw new Error("Toggle Ctrl returned an invalid flag snapshot");
  }

  return Object.fromEntries(
    Object.entries(flags).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
    ),
  );
}

async function getFlags(): Promise<Record<string, boolean>> {
  if (Date.now() < expiresAt) return snapshot;

  pending ??= readToggleCtrl()
    .then((flags) => {
      snapshot = flags;
      expiresAt = Date.now() + refreshIntervalMs;
      return snapshot;
    })
    .catch(() => {
      snapshot = {};
      expiresAt = Date.now() + failureRetryMs;
      return snapshot;
    })
    .finally(() => {
      pending = undefined;
    });

  return pending;
}

export const FeatureToggleService = {
  async getAllFeatureToggles() {
    return Object.entries(await getFlags()).map(([name, enabled]) => ({ name, enabled }));
  },
  async isFeatureEnabled(name: string): Promise<boolean> {
    const flags = await getFlags();
    return Object.hasOwn(flags, name) && flags[name] === true;
  },
};
