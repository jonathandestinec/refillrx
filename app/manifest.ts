import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RefillRx — Mani, Benin City",
    short_name: "RefillRx",
    description: "Keep recurring medicine refills on track with Mani.",
    start_url: "/",
    display: "standalone",
    background_color: "#141a16",
    theme_color: "#0d0d0c",
    icons: [
      { src: "/icons/refillrx.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/refillrx-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/refillrx-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/refillrx-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
