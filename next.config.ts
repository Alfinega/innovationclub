import type { NextConfig } from "next";

const rights = (value: string) => ({ key: "Permissions-Policy", value: `${value}, geolocation=()` });

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          rights("camera=(), microphone=(), display-capture=()"),
        ],
      },
      // Only a live class may use the camera, the microphone or the screen. The last rule that fits an address wins.
      { source: "/class/:id", headers: [rights("camera=(self), microphone=(self), display-capture=(self)")] },
      {
        // The version is in the address, so these files never change.
        source: "/python/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
