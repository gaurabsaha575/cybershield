import type { MetadataRoute } from "next";
import { APP_CONFIG } from "@cybershield/shared";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_CONFIG.name,
    short_name: "CyberShield",
    description: "Cyber Security Awareness Platform for India — Phishing, Digital Arrest, Malicious Apps.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#16325b",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
