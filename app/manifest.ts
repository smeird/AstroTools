import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Astrotools · Astrophotography planner",
    short_name: "Astrotools",
    start_url: "/",
    scope: "/",
    display: "standalone",
    description:
      "Plan an observing night and check your imaging equipment in the field.",
    theme_color: "#0c0e16",
    background_color: "#0c0e16",
    icons: [192, 512].map((size) => ({
      src: "/astrotools-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
