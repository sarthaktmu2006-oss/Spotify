import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * Soundify is a highly interactive client-rendered streaming UI: the shell
   * depends on client hooks (usePathname/useParams) and every page is rendered
   * on demand. Cache Components / PPR is intentionally left disabled so those
   * routes can render normally instead of blocking on a prerender boundary.
   */
  cacheComponents: false,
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
