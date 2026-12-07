import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: [
    "@prisma/composer",
    "@prisma/composer-prisma-cloud",
    "@prisma/orm-postgres",
    "pg",
  ],
};

export default nextConfig;
