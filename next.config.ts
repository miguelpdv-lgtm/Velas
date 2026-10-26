import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // La metadata (título, descripción, Open Graph) siempre en el <head> del
  // HTML inicial, para todos los visitantes, no al final del documento:
  // Lighthouse y varios rastreadores solo la buscan ahí.
  htmlLimitedBots: /.*/,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
