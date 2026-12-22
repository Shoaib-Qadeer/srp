"use client";

import { signIn } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { APP_LONG_NAME, APP_NAME } from "@/lib/config";
import type { Mood } from "@/lib/service";
import { makeTerritory } from "@/lib/territory";
import { MapStage } from "./MapStage";
import { TerritoryArt } from "./scenery";

const SCENES: { mood: Mood; you: string; ask: string }[] = [
  { mood: "day", you: "I helped when we got lost.", ask: "If I had a camera there, what would I see you do first?" },
  { mood: "golden", you: "I stopped the group and asked what each person remembered.", ask: "What would the you from last year have done?" },
  { mood: "campfire", you: "Waited for someone else to decide.", ask: "Who was there and could tell you what they noticed?" },
];

export function Landing({ google: hasGoogle, demo: hasDemo, failed, missing }: { missing: string[]; google: boolean; demo: boolean; failed: boolean }) {
  const google = hasGoogle && !missing.length;
  const demo = hasDemo && !missing.length;
  const [n, setN] = useState(0);
  const [name, setName] = useState("");
  const land = useMemo(() => makeTerritory("welcome"), []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setN((x) => (x + 1) % SCENES.length), 6500);
    return () => clearInterval(t);
  }, []);
  const s = SCENES[n];
  return (
    <main className="landing">
      <MapStage still mood={s.mood} width={1200} height={900} label="An illustrated island with mountains, a lake and a campfire" art={<TerritoryArt land={land} />} />
      <div className="landing-card">
        <p className="wordmark">{APP_NAME}<span>{APP_LONG_NAME}</span></p>
        <h1>You did more out there than you think.</h1>
        <p className="lead">Look back on a real activity, one question at a time, and find your own words for what you learned.</p>
        <div className="demo" key={n} aria-hidden="true"><p className="bubble you">{s.you}</p><p className="bubble">{s.ask}</p></div>
        {failed && <p className="problem" role="alert">Sign-in did not work. Please try again.</p>}
        {google && <button className="button big" onClick={() => signIn("google", { callbackUrl: "/" })}>Continue with Google</button>}
        {demo && (
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) signIn("demo", { name, callbackUrl: "/" }); }}>
            <label className="sr" htmlFor="demo">Test name</label>
            <input id="demo" value={name} onChange={(e) => setName(e.target.value)} placeholder="Test name" maxLength={30} />
            <button className="button">Test sign-in</button>
          </form>
        )}
        {missing.length > 0 && <p className="notice">Sign-in opens soon. Settings still to add: {missing.join(", ")}.</p>}
        <p className="fine">For people aged 18 and over in this first version. Your conversations stay private.</p>
      </div>
    </main>
  );
}
