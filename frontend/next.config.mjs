import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
    dest: "public",
    register: true,
    skipWaiting: true,
    disable: process.env.NODE_ENV === "development", // Crucial: Prevents caching headaches in dev
    runtimeCaching: [
        {
            urlPattern: /^https?.*/,
            handler: "NetworkFirst",
            options: {
                cacheName: "offlineCache",
                expiration: {
                    maxEntries: 200,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
    ],
});

// next.config.mjs — add this to ensure chunks are cacheable long-term
const nextConfig = {
    distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
    reactStrictMode: true,
    images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
    // ✅ Add this:
    experimental: {
        optimizeCss: true, // if you have critters installed
    },
    // ✅ Ensure static assets have long cache headers
    async headers() {
        return [
            {
                source: "/_next/static/:path*",
                headers: [
                    {
                        key: "Cache-Control",
                        value: "public, max-age=31536000, immutable",
                    },
                ],
            },
        ];
    },
};

export default withPWA(nextConfig);