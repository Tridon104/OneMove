// Original one-shot effects. Render the impact and resonances to mono PCM at
// build time. Loading a board or moving a piece never needs audio synthesis.
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const sampleRate=48000;
const tau=Math.PI*2;
const hard=[[203,.42,.029],[358,.38,.034],[548,.48,.024],[913,.46,.017],[1493,.31,.013],[2351,.18,.009],[3191,.14,.006]];
const soft=[[310,.45,.018],[621,.49,.015],[1043,.26,.011],[1790,.16,.008],[2231,.19,.006]];
const bright=[[523,.26,.029],[1123,.45,.024],[1951,.38,.019],[2923,.29,.012],[4347,.17,.006]];
const metal=[[1223,.42,.054],[1789,.29,.062],[3569,.19,.038],[5090,.11,.015]];

export async function makeSounds(folder){
  await mkdir(folder,{recursive:true});
  async function render(name,seconds,peak,design){
    let seed=127;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
    const track=new Float32Array(Math.round(sampleRate*seconds));
    function hit(start,model,pitch,amplitude,tail=1,noise=.36){
      const offset=Math.round(start*sampleRate);
      const modes=model.map(([f,g,d])=>[tau*pitch*f,g,d*tail,random()*.8]);
      let prev=0,air=0;
      for(let i=offset;i<track.length;i++){
        const t=(i-offset)/sampleRate;
        // A short felt scrape, then the wood of the piece and the hollow board.
        air=.68*air+.32*random();
        const click=(air-.67*prev)*Math.exp(-t/(.003*tail));
        prev=air;
        let y=click*noise*4;
        for(const [w,g,d,phase] of modes)y+=g*Math.sin(w*(t+.00011*(1-Math.exp(-t*340)))+phase)*Math.exp(-t/d);
        track[i]+=amplitude*y*Math.min(1,t/.00035);
      }
    }
    design(hit);
    for(let i=track.length-1;i>=0;i--){
      const echo=(track[i-373]||0)*.083-(track[i-641]||0)*.046;
      track[i]=Math.tanh((track[i]+echo)*.93)*Math.min(1,(track.length-1-i)/480);
    }
    const scale=32767*peak/track.reduce((m,x)=>Math.max(m,Math.abs(x)),.001);
    const data=Buffer.alloc(44+track.length*2);
    data.write("RIFF");data.writeUInt32LE(data.length-8,4);data.write("WAVEfmt ",8);
    data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
    data.writeUInt32LE(sampleRate,24);data.writeUInt32LE(sampleRate*2,28);
    data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);
    data.write("data",36);data.writeUInt32LE(data.length-44,40);
    track.forEach((v,i)=>data.writeInt16LE(Math.round(v*scale),44+i*2));
    await writeFile(join(folder,name+".wav"),data);
  }
  await render("tap",.089,.36,h=>h(0,soft,1.58,.91,.72,.24));
  await render("tab",.119,.42,h=>{h(0,soft,1.22,.96,.85);h(.017,bright,.88,.18,.72);});
  await render("lift",.102,.42,h=>h(0,bright,.85,.82,.77,.57));
  await render("move",.174,.72,h=>{h(0,hard,1.08,.96);h(.009,soft,.92,.35);});
  await render("capture",.225,.79,h=>{h(0,bright,1.16,.83,.94,.59);h(.036,hard,.87,1.14,1.08);h(.049,soft,1.22,.21);});
  await render("castle",.304,.68,h=>{h(0,hard,.94,.88);h(.113,hard,1.13,.91);});
  await render("bad",.207,.43,h=>{h(.041,soft,.71,.83);h(.093,soft,.58,.77);});
  await render("hint",.189,.36,h=>{h(0,soft,1.71,.65);h(.014,metal,.92,.34,.63,.1);});
  await render("reward",.325,.51,h=>{h(0,hard,1.26,.62);h(.054,metal,.95,.53);h(.103,metal,1.43,.34);});
  await render("chest",.504,.64,h=>{h(0,hard,.77,.86);h(.077,bright,.94,.88);h(.115,hard,.9,.61);h(.156,metal,1,.46);h(.194,metal,1.52,.47);h(.256,metal,.93,.35);});
}
