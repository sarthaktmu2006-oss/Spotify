import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * Soundify is a highly interactive client-rendered streaming UI: the shell
   * depends on client hooks (usePathname/useParams) and every page is rendered
   * on demand. Cache Components / PPR is intentionally left disabled so those
   * routes can render normally instead of blocking on a prerender boundary.
   */
  cacheComponents: false,
  /*
   * The dev server is proxied through an https://<port>-<id>.e2b.app preview
   * host, which is a different origin from the browser's point of view. Allow
   * those hosts so Next.js dev resources (HMR, fonts) are not blocked.
   */
  allowedDevOrigins: ["*.e2b.app", "localhost", "127.0.0.1"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
