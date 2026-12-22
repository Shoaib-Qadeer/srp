# SRP: Scout Reflection Platform

SRP helps Scouts look back on a real activity, name what they learned and see where their patrol makes a difference. It asks questions; it does not hand out answers.

This first version is for people aged 18 and over.

## What it does

| Level | What people can do |
| --- | --- |
| Scout | Reflect one question at a time, review the result before sharing it, and see it on a personal trail map |
| Patrol | Add activities, share facts, ask "What did you see me doing differently?", and talk things over with screen-free cards |
| World | Explore what other patrols chose to publish, filtered by SDG or SPICES dimension |

Guides approve members and read shared final reflections. Managers see patterns for groups of five or more. The administrator approves guides.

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
- The world map is drawn from Natural Earth data, which is in the public domain. Run `npm run world` to rebuild it.
