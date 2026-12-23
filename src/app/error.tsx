"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="panel glass wide"><h1>We lost the path for a moment</h1><p>Your saved work is safe. Try loading this page again.</p><p><button className="button" onClick={reset}>Try again</button></p></main>;
}
