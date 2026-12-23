import Link from "next/link";

export default function NotFound() {
  return <main className="panel glass wide"><h1>Nothing to see on this path</h1><p>This page is private, was removed, or never existed.</p><p><Link className="button" href="/trail">Back to my trail</Link></p></main>;
}
