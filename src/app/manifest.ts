import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ChessFive · Daily Chess", short_name: "ChessFive",
    description: "One move. Every day. Play chess with Pico.",
    start_url: "/", scope: "/", display: "standalone",
    background_color: "#ecfff9", theme_color: "#f6faff",
    icons: [192,512].map(size => ({src: "/rook-"+size+".png", sizes: size+"x"+size, type:"image/png"})),
  };
}
