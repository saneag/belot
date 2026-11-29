import { useEffect, useState } from "react";

import { BackButton } from "@/components/backButton";
import { PageHeader } from "@/components/pageHeader";

import {
  type BuildInfo,
  fetchAndroidBuildInfo,
  fetchApiBuildInfo,
  formatLocalDateTime,
  getWebBuildInfo,
  shortSha,
} from "@/helpers/versionInfo";

type RemoteState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; info: BuildInfo };

function useRemoteBuildInfo(load: () => Promise<BuildInfo>): RemoteState {
  const [state, setState] = useState<RemoteState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((info) => !cancelled && setState({ status: "ready", info }))
      .catch(() => !cancelled && setState({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [load]);

  return state;
}

function VersionCard({ title, state }: { title: string; state: RemoteState | BuildInfo }) {
  const remote = "status" in state ? state : ({ status: "ready", info: state } as const);

  return (
    <section className="bg-card text-card-foreground w-full rounded-lg border p-4">
      <h2 className="mb-2 text-lg font-medium">{title}</h2>
      {remote.status === "loading" && <p className="text-muted-foreground">Loading…</p>}
      {remote.status === "error" && <p className="text-muted-foreground">Could not load</p>}
      {remote.status === "ready" && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">Commit</dt>
          <dd className="font-mono">{shortSha(remote.info.commit)}</dd>
          <dt className="text-muted-foreground">Built</dt>
          <dd>{formatLocalDateTime(remote.info.builtAt)}</dd>
        </dl>
      )}
    </section>
  );
}

export default function VersionPage() {
  const web = getWebBuildInfo();
  const api = useRemoteBuildInfo(fetchApiBuildInfo);
  const android = useRemoteBuildInfo(fetchAndroidBuildInfo);

  return (
    <div className="relative flex h-full flex-col items-center">
      <BackButton />
      <PageHeader title="Version" />

      <div className="flex w-full flex-1 flex-col justify-center gap-4 px-6 pt-20">
        <VersionCard title="Web" state={web} />
        <VersionCard title="Backend" state={api} />
        <VersionCard title="Android" state={android} />
      </div>
    </div>
  );
}
