import Link from "next/link";

export const metadata = { title: "Privacy" };
export const dynamic = "force-dynamic";

export default function Page() {
  const contact = process.env.CONTACT_EMAIL;
  return (
    <main className="panel glass wide">
      <h1>Privacy, in plain words</h1>
      <p>SRP is a pilot for people aged 18 and over. It has no ads and sells nothing. This page applies to the website and the Android app, which shows the same website.</p>
      <h2>What we keep</h2>
      <ul>
        <li><b>From Google sign-in:</b> your name and email address. We never see your password.</li>
        <li><b>What you add:</b> the name your patrol calls you, activities, conversations, reflections, feedback, daily answers and, if you choose, an age range.</li>
        <li><b>To run the service:</b> how many times you used the AI help each day, and one sign-in cookie.</li>
      </ul>
      <h2>Who can see it</h2>
      <ul>
        <li><b>Your conversations:</b> only you, inside the app. No leader, manager or administrator is shown them.</li>
        <li><b>Your final reflection:</b> you read it first. You can change it, share it with your patrol leader or keep it private.</li>
        <li><b>Activities and results:</b> your patrol. Your Scout group sees the title and what was decided. Everyone sees an activity only when your patrol puts it on the world map.</li>
        <li><b>Patterns:</b> managers see totals, and only for groups of five or more.</li>
      </ul>
      <h2>Who helps us run it</h2>
      <ul>
        <li><b>Google</b> handles sign-in. When AI helps you, what you type is sent to Google&apos;s Gemini, even before you press send.</li>
        <li><b>Vercel</b> hosts the website and <b>MongoDB</b> stores the data.</li>
        <li><b>Voice typing</b> uses your browser&apos;s own speech service, which may send the sound to the browser&apos;s maker.</li>
      </ul>
      <h2 id="delete">Copy or delete your data</h2>
      <p>Sign in, open <b>Me</b> and go to <b>My data</b>. You can download a copy, or choose <b>Delete my data</b>. That removes your account, conversations, reflections, feedback and daily answers at once. Activities you added stay with your patrol, without your name. Backups kept by our hosting may last a little longer.</p>
      <p>We keep your data until you delete it or the pilot ends.</p>
      {contact && <><h2>Questions</h2><p>Write to <a href={`mailto:${contact}`}>{contact}</a>, also if you cannot sign in and want your data deleted.</p></>}
      <p><Link className="button glassy" href="/">Back to SRP</Link></p>
    </main>
  );
}
