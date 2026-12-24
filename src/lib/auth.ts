import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

/** Local testing only. Never available on Vercel, whatever the setting says. */
export const demoLogin = () => process.env.DEMO_LOGIN === "1" && !process.env.VERCEL;
export const googleReady = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Names of the settings still needed before anyone can sign in. Never their values. */
export function missingSettings(): string[] {
  const needed = ["NEXTAUTH_SECRET", ...(demoLogin() ? [] : ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]), ...(process.env.VERCEL ? ["MONGODB_URI", "ADMIN_EMAILS"] : [])];
  return needed.filter((name) => !process.env[name]?.trim());
}

export const authOptions: AuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600 },
  pages: { signIn: "/", error: "/" },
  providers: [
    ...(googleReady() ? [GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: { params: { prompt: "select_account", hl: "en" } },
    })] : []),
    ...(demoLogin() ? [CredentialsProvider({
      id: "demo", name: "Demo", credentials: { name: {} },
      authorize: async (c) => {
        const name = c?.name?.trim().slice(0, 30);
        return name ? { id: name, name, email: `${name.toLowerCase().replace(/[^a-z0-9]/g, "")}@demo.local` } : null;
      },
    })] : []),
  ],
  callbacks: {
    signIn: ({ account, profile }) =>
      account?.provider === "demo" ? demoLogin() : Boolean((profile as { email_verified?: boolean } | undefined)?.email_verified),
  },
};
