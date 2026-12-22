"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Result } from "@/app/actions";

export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async <T,>(work: () => Promise<Result<T>>, then?: (data: T) => void) => {
    setBusy(true);
    setError("");
    try {
      const r = await work();
      if (!r.ok) setError(r.error);
      else if (then) then(r.data);
      else router.refresh();
      return r.ok;
    } catch {
      setError("No connection. Your text is still here, so please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [router]);
  return { busy, error, setError, run, router };
}
