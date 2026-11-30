/**
 * Digital Asset Links for the Play Store app (Trusted Web Activity).
 * Lets the Android app open the site full-screen without a browser bar.
 * Set in Vercel (Production): ANDROID_PACKAGE (e.g. com.abglow.app) and
 * ANDROID_SHA256 (the SHA-256 fingerprint(s) from PWABuilder / Play Console, comma-separated).
 */
export const dynamic = "force-dynamic";

export function GET() {
  const pkg = process.env.ANDROID_PACKAGE || "com.abglow.app";
  const prints = (process.env.ANDROID_SHA256 || "7C:B5:FB:18:E6:6A:99:42:A6:69:E7:FD:C9:EB:25:79:49:2A:04:56:7F:36:1C:9D:67:F4:C6:43:25:1D:2B:26").split(",").map((s) => s.trim()).filter(Boolean);
  const body = prints.length
    ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } }]
    : [];
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
