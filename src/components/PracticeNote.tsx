"use client";

import * as act from "@/app/actions";
import { useAction } from "./use-action";

export function PracticeNote({ waiting }: { waiting: boolean }) {
  const { busy, run, router } = useAction();
  return <p className="practice"><span><b>Practice patrol.</b> Teammates here are made up. {waiting ? "Your real patrol is waiting for approval." : ""}</span>{<button className="link" disabled={busy} onClick={() => confirm("Leave the practice patrol? Everything in it will be cleared, including reflections you wrote here.") && run(act.leavePatrol, () => router.push("/welcome"))}>{waiting ? "See the request" : "Join a real one"}</button>}</p>;
}
