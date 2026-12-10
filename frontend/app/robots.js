// app/robots.js — make sure these are blocked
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
                    "/api/"
                ]
            }
        ],
        sitemap: "https://khelba.me/sitemap.xml",
        host: "https://khelba.me"
    };
}