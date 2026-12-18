import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
    dest: "public",
    register: true,
    skipWaiting: true,
    disable: process.env.NODE_ENV === "development",
    runtimeCaching: [
        {
            urlPattern: ({ url }) => {
                const isApiRoute = url.pathname.startsWith("/api/");
                const isBackendCall = url.hostname === "localhost" && url.port === "3000";
                const isSameOrigin = typeof self !== "undefined" && url.origin === self.location.origin;
                return isSameOrigin && !isApiRoute && !isBackendCall;
            },
            handler: "NetworkFirst",
            options: {
                cacheName: "offlineCache",
                expiration: { maxEntries: 200, maxAgeSeconds: 24 * 60 * 60 },
            },
        },
    ],
});

const nextConfig = {
    distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
    reactStrictMode: true,
    images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },

    // ✅ THIS IS THE FIX: Proxy /api requests to backend in development
    async rewrites() {
        if (process.env.NODE_ENV === "development") {
            return [
                {
                    source: "/api/:path*",
                    destination: "http://localhost:3000/api/:path*",
                },
            ];
        }
        return [];
    },
};

export default withPWA(nextConfig);