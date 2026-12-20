import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const config: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  // The old address keeps working: pages move to the new one, while badges,
  // the workflow file and sign-in callbacks are still served where they are,
  // so READMEs that already link here and in-flight sign-ins don't break.
  async redirects() {
    return [
      {
        source: "/:path((?!badge\\.svg|badge-pr\\.svg|try-this-pr\\.yml|auth/callback|auth/instabox/callback|api/).*)",
        has: [{ type: "host", value: "run-on-boat.vercel.app" }],
        destination: "https://trylaunchpad.vercel.app/:path",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
