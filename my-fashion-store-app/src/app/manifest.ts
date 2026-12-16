import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SMB Shops",
    short_name: "SMB Shops",
    description: "SMB Shops - Online Shopping Store",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffaf4",
    theme_color: "#c49a6c",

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
    ],

    screenshots: [
      {
        src: "/pwa-desktop.png",
        type: "image/png",
        form_factor: "wide",
        label: "SMB Shops Desktop Homepage",
      },
      {
        src: "/pwa-mobile.png",
        type: "image/png",
        form_factor: "narrow",
        label: "SMB Shops Mobile Homepage",
      },
    ],
  };
}