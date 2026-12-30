// Run from the repository root after changing crown-lake.svg. The checked-in
// WebP keeps Android startup independent of the WebView, browser and network.
import sharp from "sharp";
await sharp("android/art/crown-lake.svg",{density:144})
  .webp({quality:95,alphaQuality:100}).toFile("android/app/src/main/res/drawable-nodpi/crown_lake.webp");
