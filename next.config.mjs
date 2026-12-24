/**
 * Security headers on every response. The CSP here is deliberately small (frame-ancestors, base-uri,
 * object-src): it can't break Next's inline scripts, Google sign-in, analytics or fonts. A full
 * script-src policy needs nonces and a real-browser pass first.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
];

/**
 * V_45: the one page another site may show in a frame (src/app/embed/route.ts): a headline and a link, no script and no form, so
 * there is nothing a page around it could trick a reader into pressing.
 */
const embedHeaders = [
  ...securityHeaders.filter((h) => !["X-Frame-Options", "Content-Security-Policy"].includes(h.key)),
  { key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors *; base-uri 'none'; form-action 'none'" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      { source: "/((?!embed$).*)", headers: securityHeaders },
      { source: "/embed", headers: embedHeaders },
    ];
  },
};
export default nextConfig;
