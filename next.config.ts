import type { NextConfig } from "next";

// Turbopack (the default bundler since Next 16) only watches modules the app imports.
// The game's runtime data (the data folder, see utils/dataDir.ts) is read with fs by
// the server, so writing it never triggers a reload in development.
const nextConfig: NextConfig = {
  allowedDevOrigins: ['*.ngrok-free.app'],
  // Lets the e2e dev server use its own build dir so it doesn't fight over
  // .next/ with a dev server the developer already has running.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
