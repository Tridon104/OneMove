// Pre-render the entire native launch from vector sources. The app decodes
// two local textures without loading a font, the network or a JS engine.
import sharp from "sharp";
import {readFile} from "node:fs/promises";
const output="android/app/src/main/res/drawable-nodpi/";
const read=name=>readFile("android/art/"+name+".svg","utf8");
const sky=await read("sky");
const flight=await read("flight");

function runway(){
  // Project five lanes onto the cloud bridge. The centre of the eighth
  // row is also the anchor for the five stars in SkyFlight.
  const extent=y=>45+.85*y;
  const rows=[0,8,18,31,49,74,108,151,213,303,337];
  const quad=(x,y,w,z,a,b,colour)=>{
    const coords=[x*a,y,x*b,y,w*b,z,w*a,z].map(n=>n.toFixed(2)).join(" ");
    return '<polygon fill="'+colour+'" points="'+coords+'"/>';
  };
  let road='<g transform="translate(357 614)">';
  road+=quad(45,0,extent(337),337,-1.07,1.07,"#166f96");
  road+=quad(45,0,extent(337),337,-1.05,1.05,"#ffbe39");
  road+=quad(45,0,extent(337),337,-1.03,1.03,"#fff9b6");
  for(let i=1;i<rows.length;i++){
    const y=rows[i-1],z=rows[i],x=extent(y),w=extent(z);
    road+=quad(x,y,w,z,-1,1,"#e8ffff");
    for(let j=0;j<5;j++){
      const a=j*.4-1,b=a+.4;
      const colour=(i+j)%2?"#27cebd":"#fffbdd";
      road+=quad(x,y,w,z,a,b,colour);
      road+=quad(x,y,w,z,a,b,"url(#edge)");
    }
  }
  return road+quad(45,0,extent(337),337,-1,1,"url(#air)")+"</g>";
}
const defs=`<defs>
 <linearGradient id="edge" x2="0" y2="1">
 <stop stop-color="#fff" stop-opacity=".6"/><stop offset=".065" stop-color="#fff" stop-opacity=".05"/>
 <stop offset=".93" stop-color="#3587dc" stop-opacity=".06"/><stop offset="1" stop-color="#2372cd" stop-opacity=".25"/>
 </linearGradient>
 <linearGradient id="air" x2="0" y2="1">
 <stop stop-color="#fffddd" stop-opacity=".95"/><stop offset=".37" stop-color="#ffffff" stop-opacity=".06"/>
 <stop offset=".64" stop-color="#0264b2" stop-opacity=".21"/><stop offset="1" stop-color="#015ba5" stop-opacity=".54"/>
 </linearGradient>
</defs>`;
await sharp(Buffer.from(sky),{density:108}).webp({quality:93}).toFile(output+"flight_sky.webp");
await sharp(Buffer.from(flight.replace("<!-- Road -->",defs+runway())),{density:144})
  .webp({quality:96,alphaQuality:100}).toFile(output+"flight_cast.webp");

// On Android 12+ the platform briefly shows a centred mark before the first
// Activity frame. Keep the wings inside the system's circular safe area.
const symbols=flight.slice(flight.indexOf("<defs>"),flight.indexOf("</defs>")+7);
const emblem=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="576" height="576" viewBox="-288 -288 576 576">
  ${symbols}
  <use xlink:href="#feathers" transform="translate(-177 -47) scale(.93)"/>
  <use xlink:href="#feathers" transform="translate(177 -47) scale(-.93 .93)"/>
  <use xlink:href="#coin" transform="translate(0 -8) scale(3.43)"/>
  <use xlink:href="#spark" transform="translate(73 -91)" fill="white"/>
  <use xlink:href="#spark" transform="translate(-96 78) scale(.58)" fill="white"/>
</svg>`;
await sharp(Buffer.from(emblem)).webp({quality:96,alphaQuality:100}).toFile(output+"flight_emblem.webp");
