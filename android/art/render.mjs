// Pre-render the entire native launch from vector sources. The app decodes
// two local textures without loading a font, the network or a JS engine.
import sharp from "sharp";
import {readFile} from "node:fs/promises";
const output="android/app/src/main/res/drawable-nodpi/";
const read=name=>readFile("android/art/"+name+".svg","utf8");
const sky=await read("sky");
const flight=await read("flight");

// One pre-rendered row. The same silhouettes are used for ivory and gold.
function army(){
  const pieces=[
    '<path d="M22 44Q30 34 27 27A11 11 0 1 1 37 27Q34 34 42 44Z"/><path d="M23 30H41"/>',
    '<path d="M19 44Q19 37 30 31L32 23L17 32Q8 31 12 23L23 12L22 5L31 9Q49 8 48 44Z"/><circle cx="25" cy="17" r="2" fill="#233b6b" stroke="none"/><path d="M35 14Q44 21 42 33" stroke="#fff" stroke-width="3" fill="none"/>',
    '<path d="M20 44Q28 38 25 33Q12 24 31 8L35 11L28 22L39 15Q50 28 39 33Q36 38 44 44Z"/><circle cx="31" cy="7" r="4"/><path d="M21 34H43"/>',
    '<path d="M19 44L22 25L16 20V8H24V14H29V8H35V14H40V8H48V20L42 25L45 44Z"/><path d="M22 25H42"/>',
    '<path d="M19 44L13 16L25 25L32 10L39 25L51 16L45 44Z"/><circle cx="13" cy="15" r="4"/><circle cx="32" cy="9" r="5"/><circle cx="51" cy="15" r="4"/><path d="M20 36H44"/>',
  ];
  let out='<defs><linearGradient id="goldPiece" x2="0.35" y2="1"><stop stop-color="#fffdd5"/><stop offset=".45" stop-color="#ffe563"/><stop offset="1" stop-color="#ff9417"/></linearGradient><linearGradient id="icePiece" x2=".6" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#e4fbff"/><stop offset="1" stop-color="#75b0e8"/></linearGradient></defs>';
  for(let i=0;i<10;i++){
    out+='<g transform="translate('+64*i+' 954)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" stroke="'+(i<5?'#264478':'#974119')+'" fill="url(#'+(i<5?'icePiece':'goldPiece')+')">'+pieces[i%5]+'<path d="M17 44H47L52 52Q55 58 48 58H16Q9 58 12 52Z"/><path d="M19 49H38" stroke="#fff" opacity=".8"/></g>';
  }
  return out;
}

function runway(){
  // Project the eight files onto the cloud bridge. The centre of the seventh
  // row is also the anchor for the five pieces in SkyFlight.
  const extent=y=>45+.85*y;
  const rows=[0,12,28,48,74,108,151,213,337];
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
    for(let j=0;j<8;j++){
      const a=j*.25-1,b=a+.25;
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
await sharp(Buffer.from(flight.replace("<!-- Road -->",defs+runway()+army())),{density:144})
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
