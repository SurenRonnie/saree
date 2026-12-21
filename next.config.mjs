/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // WebP only: AVIF takes ~10x more CPU to encode, and on the shared VPS a page of
    // first-time (uncached) AVIF variants took 20–50 s per image, queueing every request
    // behind it. WebP is nearly as small and encodes in a fraction of the time.
    formats: ["image/webp"],
    // Fewer widths = fewer variants to encode and better cache reuse. Nothing on the
    // site is wider than a full-HD screen, so 2048/3840 only cost CPU.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    // Keep optimised images for 7 days (browser + server). Stale entries are re-checked
    // cheaply against the source file's ETag, so changed photos still refresh.
    minimumCacheTTL: 604800,
    // admin uploads live on Vercel Blob in production (local dev serves them from /uploads)
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "@react-three/drei"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // OAuth discovery for the admin MCP connector (Claude / ChatGPT)
    return {
      beforeFiles: [
        { source: "/.well-known/oauth-authorization-server", destination: "/api/oauth/metadata" },
        { source: "/.well-known/oauth-authorization-server/:path*", destination: "/api/oauth/metadata" },
        { source: "/.well-known/openid-configuration", destination: "/api/oauth/metadata" },
        { source: "/.well-known/oauth-protected-resource", destination: "/api/oauth/resource" },
        { source: "/.well-known/oauth-protected-resource/:path*", destination: "/api/oauth/resource" },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      { source: "/admin/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
