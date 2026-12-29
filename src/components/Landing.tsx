"use client";

import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { APP_LONG_NAME, APP_NAME } from "@/lib/config";
import { SPICES } from "@/lib/catalog";
import type { Mood } from "@/lib/types";
import { useScene } from "@/scene/store";
import { Panel } from "./kit";

const SCENES: { mood: Mood; you: string; ask: string; shows: string }[] = [
  { mood: "day", you: "I helped when we got lost.", ask: "If I had a camera there, what would I see you do first?", shows: "" },
  { mood: "golden", you: "I stopped the group and asked what each person remembered.", ask: "What would the you from last year have done?", shows: "Making decisions" },
  { mood: "campfire", you: "Waited for someone else to decide.", ask: "Who was there and could tell you what they noticed?", shows: "Listening actively" },
  { mood: "aurora", you: "The youngest one. She said I looked calm. I wasn't!", ask: "What did you do so that nobody could tell?", shows: "Managing emotions" },
];

export function Landing({ google: hasGoogle, demo: hasDemo, failed, missing }: { missing: string[]; google: boolean; demo: boolean; failed: boolean }) {
  const google = hasGoogle && !missing.length;
  const demo = hasDemo && !missing.length;
  const [n, setN] = useState(0);
  const [name, setName] = useState("");
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setN((x) => (x + 1) % SCENES.length), 7000);
    return () => clearInterval(t);
  }, []);
  const s = SCENES[n];
  useScene({ mode: "island", seed: "welcome", mood: s.mood, crew: 7, grown: SPICES.map((x) => x.id), pins: [], trail: false }, [n]);
  return (
    <Panel size="wide" className="landing">
      <p className="wordmark"><b>{APP_NAME}</b> {APP_LONG_NAME}</p>
      <h1>You did more out there than you think.</h1>
      <p className="lead">Tell the story of a real adventure. Find your own words for what you learned, and watch your patrol&apos;s island grow with it.</p>
      <div className="demo" key={n} aria-hidden="true"><p className="bubble you">{s.you}</p>{s.shows && <p className="shown">{s.shows}</p>}<p className="bubble">{s.ask}</p></div>
      {failed && <p className="problem" role="alert">Sign-in did not work. Please try again.</p>}
      {google && <button className="button big wide" onClick={() => signIn("google", { callbackUrl: "/" })}>Continue with Google</button>}
      {demo && (
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) signIn("demo", { name, callbackUrl: "/" }); }}>
          <label className="sr" htmlFor="demo">Test name</label><input id="demo" value={name} onChange={(e) => setName(e.target.value)} placeholder="Test name" maxLength={30} /><button className="button">Test sign-in</button>
        </form>
      )}
      {missing.length > 0 && <p className="note">Sign-in opens soon. Settings still to add: {missing.join(", ")}.</p>}
      <p className="fine">For people aged 18 and over in this first version. Your conversations stay private. <a href="/privacy">Privacy</a></p>
    </Panel>
  );
}
