// app/robots.js
export default function robots() {
    return {
        rules: [
            {
                userAgent: "*",
                allow: [
                    // "/",   ← remove this line
                    "/features",
                    "/academy",
                    "/notes",
                    "/battle",
                    "/rulebook",
                    "/login",
                    "/register"
                ],
                disallow: [
                    "/dashboard",
                    "/social",
                    "/profile",
                    "/admin",
                    "/auth",
                    "/api/"
                ]
            }
        ],
        sitemap: "https://khelba.me/sitemap.xml",
        host: "https://khelba.me"
    };
}