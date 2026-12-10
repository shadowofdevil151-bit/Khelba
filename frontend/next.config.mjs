import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
    dest: "public",
    register: true,
    skipWaiting: true,
    disable: process.env.NODE_ENV === "development", // Crucial: Prevents caching headaches in dev
    fallbacks: {
        Document: "/offline", // ✅ Routes offline navigation to /offline
    },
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

const nextConfig = {
    distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
    reactStrictMode: true,
    images: { remotePatterns: [{ protocol: "https", hostname: "**" }] }
};

export default withPWA(nextConfig);