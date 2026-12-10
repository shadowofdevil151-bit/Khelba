export default function robots() {
    return {
        rules: [
            {
                userAgent: "*",
                allow: ["/", "/features", "/login", "/register"],
                disallow: [
                    "/dashboard",
                    "/academy",
                    "/battle",
                    "/notes",
                    "/social",
                    "/profile",
                    "/admin",
                    "/auth",
                    "/forgot-password",
                    "/reset-password",
                    "/set-password",
                    "/verify-email",
                    "/aura-demo",
                    "/api/"
                ]
            }
        ],
        sitemap: "https://khelba.me/sitemap.xml",
        host: "https://khelba.me"
    };
}