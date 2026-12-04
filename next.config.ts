import type { NextConfig } from "next";

const STATIC_PAGES =
  "index|services|industries|software|about|models|cameras|articles|partners|privacy|privacidad";

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      { source: "/", destination: "/en/index", permanent: false },
      { source: "/en", destination: "/en/index", permanent: false },
      { source: "/es", destination: "/es/index", permanent: false },
      { source: "/privacy", destination: "/en/privacy", permanent: true },
      { source: "/privacy-policy", destination: "/en/privacy", permanent: true },
      { source: "/privacidad", destination: "/es/privacidad", permanent: true },
      { source: "/politica-de-privacidad", destination: "/es/privacidad", permanent: true },
      { source: "/es/privacy", destination: "/es/privacidad", permanent: true },
      { source: "/en/privacidad", destination: "/en/privacy", permanent: true },
      {
        source: "/:oldLocale(en|es)/services/:locale(en|es)/services/:slug",
        destination: "/:locale/services/:slug",
        permanent: true,
      },
      {
        source: "/:locale(en|es)/article",
        has: [{ type: "query", key: "slug" }],
        destination: "/:locale/article/:slug",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: `/:locale(en|es)/:page(${STATIC_PAGES})`,
          destination: "/:locale/:page.html",
        },
        {
          source: "/:locale(en|es)/services/:slug",
          destination: "/:locale/services/:slug.html",
        },
      ],
      afterFiles: [
        // SPA fallback for panels (avoid rewriting index.html onto itself)
        {
          source: "/user-panel/:path*",
          destination: "/user-panel/index.html",
        },
        {
          source: "/admin-panel/:path*",
          destination: "/admin-panel/index.html",
        },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
