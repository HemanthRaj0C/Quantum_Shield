import os from "node:os";
import type { NextConfig } from "next";

// Let phones on the local network open the dev server, whatever this laptop's address is today.
const lanAddresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i && i.family === "IPv4" && !i.internal)
  .map((i) => i!.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", ...lanAddresses],
  reactCompiler: true,
  // Order-finding can take longer than the default 30 s proxy timeout.
  experimental: { proxyTimeout: 180_000 },
  async rewrites() {
    return [{ source: "/api/:path*", destination: "http://localhost:5000/api/:path*" }];
  },
};

export default nextConfig;
