import { PHASE_PRODUCTION_BUILD } from "next/constants";
import type { NextConfig } from "next";

export default function nextConfig(phase: string): NextConfig {
  if (process.env.NTP_DESKTOP !== "1") return {};

  return {
    ...(phase === PHASE_PRODUCTION_BUILD ? { output: "export" } : { distDir: ".next-desktop" }),
    images: { unoptimized: true },
  };
}
