import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
    dest: "public",
    register: true,
    skipWaiting: true,
    disable: process.env.NODE_ENV === "development",
    runtimeCaching: [
        {
            urlPattern: /^https?.*/,
            handler: "NetworkFirst",
            options: {
                cacheName: "offlineCache",
                expiration: {
                    maxEntries: 200,
                    maxAgeSeconds: 24 * 60 * 60,
                },
            },
        },
    ],
});

const nextConfig = {
    distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
    reactStrictMode: true,
    images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
    // ✅ Removed optimizeCss - requires critters package which isn't installed
    // If you want CSS optimization, install critters: npm install critters
    // experimental: { optimizeCss: true },
};

export default withPWA(nextConfig);