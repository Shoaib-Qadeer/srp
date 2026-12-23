"use client";

import * as act from "@/app/actions";
import { REACTIONS, type ReactionId } from "@/lib/types";
import { useAction } from "./use-action";

export function Cheers({ id, cheers }: { id: string; cheers: { id: ReactionId; count: number; mine: boolean }[] }) {
  const { busy, run } = useAction();
  return <div className="cheers" role="group" aria-label="React">{REACTIONS.map((r) => { const c = cheers.find((x) => x.id === r.id)!; return <button key={r.id} type="button" disabled={busy} aria-pressed={c.mine} title={r.label} onClick={() => run(() => act.react({ activityId: id, kind: r.id }))}><span aria-hidden="true">{r.icon}</span><span className="sr">{r.label}</span>{c.count || ""}</button>; })}</div>;
}
