/**
 * Proves that the Android app and this site belong together. Without it the app shows an address bar.
 * The first fingerprint is the upload key. Google Play signs with a key of its own: copy that one from
 * Play Console (Test and release > App integrity) into ANDROID_FINGERPRINTS on Vercel. Fingerprints are public.
 */
const UPLOAD_KEY = "77:99:13:39:31:52:86:DB:6B:60:2A:5A:B0:9D:E6:03:1F:1F:F3:0C:AA:2B:F1:10:01:B1:91:07:A9:40:9B:77";

export const dynamic = "force-dynamic";

export function GET() {
  const more = (process.env.ANDROID_FINGERPRINTS ?? "").split(",").map((x) => x.trim().toUpperCase()).filter((x) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x));
  return Response.json([{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: { namespace: "android_app", package_name: "io.github.shoaib_qadeer.srp", sha256_cert_fingerprints: [UPLOAD_KEY, ...more] },
  }], { headers: { "cache-control": "public, max-age=300" } });
}
