# SRP: Scout Reflection Platform

SRP helps Scouts look back on a real activity, name what they learned and see where their patrol makes a difference. It asks questions; it does not hand out answers.

This first version is for people aged 18 and over.

## What it does

| Level | What people can do |
| --- | --- |
| Scout | Reflect one question at a time by the campfire, answer a small daily question, watch their own island grow, and turn a reflection into words for a CV or interview |
| Patrol | Tell an adventure in one sentence and let it be sorted into fields, find and plan the next one, pin memories, send kudos, react, replay the patrol's story, and talk things over with a phone in the middle |
| World | Turn a 3D globe, ask how others handled a problem, and turn someone else's adventure into a plan |

**Practice patrol.** Anyone who has confirmed they are 18 can try everything at once with made-up teammates, marked "(sample)". Practice data never reaches the world map, the patterns or the admin page. The globe also shows made-up camps, marked "Example", which can be switched off.

**Help while typing.** Every longer text box shows what is already clear and what is missing. That part runs in the browser. With a Gemini key, a short hint follows after a pause, which means that typed text is sent to Google before the person presses send. The 18+ screen says so. Voice input uses the browser's own speech service, which may send audio to the browser's maker.

**How it is organized.** A city has Scout groups, a Scout group has patrols, a patrol has Scouts. A patrol adds an adventure, then activities inside it. By the fire it decides together whether each one worked, partly worked or didn't, and whether that was felt or measured. Results add up for the patrol, the Scout group, the city and the administrator.

**Who can do what.** Anyone over 18 can sign up a patrol, and leads it. A patrol's code lets Scouts in straight away; removing someone changes the code. The leader reads shared final reflections. Managers see patterns for groups of five or more. Other patrols in the same Scout group see an activity's title and what was decided, never stories, names or reflections.

**Administration** is at `/admin`, and nothing in the app links to it. Only the addresses in `ADMIN_EMAILS` get in. The switch "New patrols need my approval" is on by default. When it is off, anyone can start a patrol and use the AI help, up to `AI_TOTAL_LIMIT` calls a day in total.

**The science.** `src/data/science.ts` holds short notes that are matched by the words a patrol used. Each gives the scientific word, why it happens, when it does not hold and a small test. People are asked for their own guess first. The science shows on activities, ideas, plans, reflections, world stories and in the patrol's science notebook. Have a teacher or scientist review them before wide use. When no note fits, AI may write one, and the page says so.

## Rules the code enforces

- A skill appears only with an exact quote from the Scout. Anything the AI invents is dropped (`src/lib/evidence.ts`).
- Every AI or card conversation asks for an action behind the change. The code decides this, not the prompt.
- Conversations are never shared. Final reflections are shared only after the Scout has read them.
- Impact comes from activity descriptions and shared reflections. Nobody types it in, and private reflections never count.
- Others' facts and reflections stay hidden until a Scout has told their own story.
- All access checks live in `src/lib/service.ts` and are covered by `tests/`.

## Moods on the map

| Mood | When it appears |
| --- | --- |
| Dawn | Nothing has been added yet |
| Daylight | Everything is up to date |
| Golden hour | An activity is waiting to be looked back on |
| Campfire | Someone asked for feedback, or answered |
| Aurora | Something was finished or added recently |

## Run it on your computer

```bash
npm install
cp .env.example .env.local
npm run dev
```

To try it without Google, MongoDB or Gemini, put this in `.env.local`:

```
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=any-long-text
DEMO_LOGIN=1
ADMIN_EMAILS=admin@demo.local
```

Sign in as `admin`, and use other names in private windows. Without MongoDB, everything is forgotten when the server stops.

## Put it online with Vercel

1. Import this repository in Vercel.
2. Add the settings from `.env.example`, except `DEMO_LOGIN`. Set `NEXTAUTH_URL` to the live address.
3. In Google Cloud, create an OAuth client of type "Web application" and add this redirect address: `https://YOUR-ADDRESS/api/auth/callback/google`. Publish the consent screen so that anyone can sign in.
4. In MongoDB Atlas, allow connections from Vercel.
5. Put your own email in `ADMIN_EMAILS`. It must be the Google account you sign in with.
6. Redeploy after adding or changing settings. Until the required ones are there, the welcome page lists what is missing.
7. Use a Gemini key with billing turned on before other people use the app. Google's terms require the paid service for apps offered in the EEA, Switzerland and the UK, and do not allow apps likely to be used by people under 18.

## Checks

```bash
npm test
npm run typecheck
npm run build
```

## Good to know

- Skill wording is close to ESCO, but it is not an official mapping yet.
- Without AI, skills and goals are found with English keywords only.
- The distress and cruelty checks are simple word lists plus the AI's judgment. They will miss things, so human safeguarding is still needed.
- The islands and the globe are drawn live with three.js. On a slow device the glass turns solid; without WebGL a plain sky is shown.
- Practice patrols use AI only for guides, administrators and the email domains in `AI_TRUSTED_DOMAINS`, so strangers cannot use up the Gemini budget.
- The world map is drawn from Natural Earth data, which is in the public domain. Run `npm run world` to rebuild it.

## Speed

Put the Vercel function region next to the MongoDB cluster: every screen asks the database a few questions, so distance is what people feel. `/admin` has a "Speed" check that shows both the region and the time to the database. The main screens load ahead of time and are kept for a minute; anything a person changes clears that. To imitate a distant database locally, start with `MEMORY_DELAY=90`.

## Language

Everything is in English: screens, voice typing, form messages and the AI. The rule for the AI is `ENGLISH` in `src/lib/gemini.ts` and goes out with every request. Only quotes stay in the words a person used, because they are the proof behind a skill.

## Android app

`android/` holds a small Android app that opens this website full screen (a Trusted Web Activity, made with Bubblewrap). Change the website and the app changes with it; a new app version is only needed for a new icon, name or address. `.github/workflows/android.yml` builds it. The unsigned files are on the Actions page, under the latest run. The signing key is not in this repository.

The address bar disappears once `/.well-known/assetlinks.json` lists the key that signed the app. After the first upload, copy the SHA-256 fingerprint of the app signing key from Play Console into `ANDROID_FINGERPRINTS` on Vercel and redeploy.
