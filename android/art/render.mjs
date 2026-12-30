// Render both layers from the same composition. No network or WebView at launch.
import sharp from "sharp";
import {readFile} from "node:fs/promises";
const svg=await readFile("android/art/crown-lake.svg","utf8");
const [lake,pico]=svg.split("<!-- Floating layer -->");
const defs=lake.slice(0,lake.indexOf("</defs>")+7);
const output="android/app/src/main/res/drawable-nodpi/";
const layer=source=>sharp(Buffer.from(source),{density:144}).webp({quality:95,alphaQuality:100});
await layer(lake+"</svg>").toFile(output+"crown_lake.webp");
// x = -164…164, y = 228…548 in LaunchScreen's logical coordinates.
await layer(defs+pico).extract({left:312,top:456,width:656,height:640}).toFile(output+"pico_raft.webp");
