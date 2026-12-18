export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/features",
          "/academy",
          "/notes",
          "/battle",
          "/rulebook",
          "/dashboard",
          "/login",
          "/register",
        ],
        disallow: [
          "/social",
          "/profile",
          "/admin",
          "/auth",
          "/api",
          "/set-password",
          "/reset-password",
          "/verify-email",
          "/forgot-password",
        ],
      },
    ],
    sitemap: "https://khelba.me/sitemap.xml",
    host: "https://khelba.me",
  };
}