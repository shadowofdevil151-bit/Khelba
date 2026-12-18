// app/sitemap.js
export default function sitemap() {
    const baseUrl = "https://khelba.me";
    const now = new Date().toISOString();

    // Public pages that should be indexed
    const publicPages = [
        {
            url: baseUrl,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 1.0
        },
        {
            url: `${baseUrl}/features`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.9
        },
        {
            url: `${baseUrl}/academy`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.9
        },
        {
            url: `${baseUrl}/notes`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.9
        },
        {
            url: `${baseUrl}/battle`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.9
        },
        {
            url: `${baseUrl}/rulebook`,
            lastModified: now,
            changeFrequency: "monthly",
            priority: 0.7
        },
        {
            url: `${baseUrl}/login`,
            lastModified: now,
            changeFrequency: "monthly",
            priority: 0.4
        },
        {
            url: `${baseUrl}/register`,
            lastModified: now,
            changeFrequency: "monthly",
            priority: 0.5
        }
    ];

    return publicPages;
}