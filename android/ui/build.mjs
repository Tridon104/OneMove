import {flatArt} from "./flat-art.mjs";
import {makeSprites} from "./sprites.mjs";
import {makeSounds} from "./samples.mjs";
import {build} from "esbuild";
import {compile} from "@tailwindcss/node";
import {appendFile,mkdir,readFile,writeFile,rm} from "node:fs/promises";
import {resolve,dirname,basename} from "node:path";
import {fileURLToPath} from "node:url";

process.chdir(fileURLToPath(new URL("../../",import.meta.url)));
const version=(await readFile("android/app/build.gradle","utf8")).match(/versionName '([0-9.]+)'/);
if(!version)throw new Error("Missing Android version name");
const outdir="android/app/build/generated/gameAssets/game";
// Do not package stale code-split chunks from the previous build.
await rm(outdir,{recursive:true,force:true});
await mkdir(outdir,{recursive:true});
const {metafile}=await build({
  metafile:true,
  entryPoints:["android/ui/game.tsx","android/ui/gate.tsx"],format:"esm",splitting:true,chunkNames:"chunk-[hash]",bundle:true,minify:true,outdir,
  external:["./valley.webp","./hills.webp","./plinth.webp"],
  target:"chrome100",loader:{".woff2":"file",".module.css":"local-css"},
  define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_ADSTERRA_ENABLED":"false","process.env":"{}"},
  alias:{"next/script":resolve("android/ui/disable-script.ts"),"next/link":resolve("android/ui/privacy-link.tsx")},
  plugins:[{name:"styles",setup(context){
    flatArt(context,readFile);
    context.onLoad({filter:/[/\\]lib[/\\]release\.ts$/},()=>({
      contents:'export const RELEASE="Android '+version[1]+'";',loader:"ts"
    }));
    context.onLoad({filter:/globals\.css$/},async({path})=>{
      const css=await compile(await readFile(path,"utf8"),{base:dirname(path),onDependency(){}});
      return {contents:css.build(["antialiased","sr-only","hidden","flex","grid","block","w-full","relative","absolute"]),loader:"css"};
    });
  }}]
});
for(const [page,entry] of [["index","game"],["gate","gate"]]){
  // Discover synchronous chunks in the HTML, without fetching account or share code.
  const chunks=new Set();
  function preload(path){
    for(const dep of metafile.outputs[path].imports){
      if(dep.kind!=="import-statement"||chunks.has(dep.path))continue;
      chunks.add(dep.path);
      preload(dep.path);
    }
  }
  preload(outdir+"/"+entry+".js");
  const links=[...chunks].map(file=>`<link rel="modulepreload" href="/_game/${basename(file)}">`);
  if(entry==="game"){
    // Read the first scene in parallel with JS, not after React's first layout.
    for(const art of ["valley","plinth","symbols"])
      links.push(`<link rel="preload" as="image" href="/_game/${art}.webp">`);
  }
  for(const file of Object.keys(metafile.outputs)){
    if(/-latin-wght-normal-.*woff2$/.test(file))
      links.push(`<link rel="preload" as="font" type="font/woff2" crossorigin href="/_game/${basename(file)}">`);
  }
  await writeFile(outdir+"/"+page+".html",`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src blob: data:; base-uri 'none'; form-action 'none'">
<title>ChessFive</title>
${links.join("\n")}
<link rel="stylesheet" href="/_game/${entry}.css">
<script type="module" src="/_game/${entry}.js"></script></head><body><div id="game"></div></body></html>`);

}
await appendFile(outdir+"/game.css","\n"+await makeSprites(outdir));
await makeSounds(resolve(outdir,"../sfx"));
