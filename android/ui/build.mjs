import {makeSounds} from "./samples.mjs";
import {build} from "esbuild";
import {compile} from "@tailwindcss/node";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";

process.chdir(fileURLToPath(new URL("../../",import.meta.url)));
const version=(await readFile("android/app/build.gradle","utf8")).match(/versionName '([0-9.]+)'/);
if(!version)throw new Error("Missing Android version name");
const outdir="android/app/build/generated/gameAssets/game";
await mkdir(outdir,{recursive:true});
await build({
  entryPoints:["android/ui/game.tsx"],bundle:true,minify:true,outdir,
  target:"chrome100",loader:{".woff2":"file",".module.css":"local-css"},
  define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_ADSTERRA_ENABLED":"false","process.env":"{}"},
  alias:{"next/script":resolve("android/ui/disable-script.ts"),"next/link":resolve("android/ui/privacy-link.tsx")},
  plugins:[{name:"styles",setup(context){
    context.onLoad({filter:/[/\\]lib[/\\]release\.ts$/},()=>({
      contents:'export const RELEASE="Android '+version[1]+'";',loader:"ts"
    }));
    context.onLoad({filter:/globals\.css$/},async({path})=>{
      const css=await compile(await readFile(path,"utf8"),{base:dirname(path),onDependency(){}});
      return {contents:css.build(["antialiased","sr-only","hidden","flex","grid","block","w-full","relative","absolute"]),loader:"css"};
    });
  }}]
});
await writeFile(outdir+"/index.html",`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src blob: data:; base-uri 'none'; form-action 'none'">
<title>ChessFive</title><link rel="stylesheet" href="/_game/game.css">
<script defer src="/_game/game.js"></script></head><body><div id="game"></div></body></html>`);

await makeSounds(resolve(outdir,"../sfx"));
