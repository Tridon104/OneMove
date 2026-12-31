// Original one-shot effects. Render the impact and resonances to mono PCM at
// build time. Loading a board or moving a piece never needs audio synthesis.
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const sampleRate=48000;
const tau=Math.PI*2;
// [frequency, relative amplitude, decay in seconds]. The board has a
// fixed cavity resonance. The smaller piece rings higher and dies first.
const board=[[236,.54,.037],[369,.58,.035],[506,.32,.021],[717,.29,.019],[981,.21,.012],[1472,.14,.009]];
const walnut=[[386,.46,.017],[648,.51,.014],[1116,.32,.012],[1576,.24,.009],[2214,.15,.006],[3023,.08,.004]];
const maple=[[585,.31,.015],[883,.46,.013],[1368,.43,.009],[1957,.22,.006],[2830,.14,.005],[3912,.06,.003]];
const metal=[[1392,.4,.069],[2145,.22,.07],[3569,.19,.038],[5090,.11,.015]];

export async function makeSounds(folder){
  await mkdir(folder,{recursive:true});
  async function render(name,seconds,peak,design){
    let seed=127;
    for(const letter of name)seed=Math.imul(seed,31)+letter.charCodeAt(0);
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
    const track=new Float32Array(Math.round(sampleRate*seconds));
    function hit(start,model,pitch,amplitude,tail=1,noise=.36){
      const offset=Math.round(start*sampleRate);
      const modes=model.map(([f,g,d])=>[tau*pitch*f,g,d*tail,random()*.8]);
      let grain=0,air=0,body=0;
      for(let i=offset;i<track.length;i++){
        const t=(i-offset)/sampleRate;
        // Filter the contact transient twice to avoid a brittle hiss on speakers.
        grain+=.38*(random()-grain);
        air+=.36*(grain-air);
        body+=.045*(air-body);
        let y=(air-body)*noise*4*Math.exp(-t/(.004*tail));
        for(const [w,g,d,phase] of modes)y+=g*Math.sin(w*t+phase)*Math.exp(-t/d);
        track[i]+=amplitude*y*(1-Math.exp(-t/.00065));
      }
    }
    // A soft granular rub as the felt base lifts off the square.
    function felt(start,level){
      let low=0,high=0,fiber=0;
      for(let i=Math.round(start*sampleRate);i<track.length;i++){
        const t=i/sampleRate-start;
        fiber+=.3*(random()-fiber);
        high+=.19*(fiber-high);
        low+=.09*(high-low);
        track[i]+=level*(high-low)*(1-Math.exp(-t/.004))*Math.exp(-t/.013);
      }
    }
    // A hard rim contact followed by the damped knock of the flat base.
    // Pitch falls slightly as the base settles, with a different grain per sample.
    function place(start,pitch,weight){
      const offset=Math.round(start*sampleRate);
      let surface=0,grain=0;
      for(let i=offset;i<track.length;i++){
        const t=(i-offset)/sampleRate;
        const bend=t+.00053*(1-Math.exp(-t/.0036));
        const phase=tau*pitch*bend;
        surface+=.44*(random()-surface);
        grain+=.14*(surface-grain);
        const edge=(surface-grain)*1.16*Math.exp(-t/.0022)
          +.32*Math.sin(2385*phase)*Math.exp(-t/.0017)
          +.39*Math.sin(1170*phase)*Math.exp(-t/.0043);
        const knock=(.72*Math.sin(488*phase)+.42*Math.sin(764*phase+.3)
          +.48*grain)*Math.exp(-t/.009);
        const body=(.5*Math.sin(phase*308-.6)+.26*Math.sin(tau*193*t))*Math.exp(-t/.022);
        track[i]+=weight*(edge+knock+body)*(1-Math.exp(-t/.00021));
      }
      // Rim, felt contact and a short sympathetic vibration in the board.
      hit(start+.0042,walnut,pitch*.91,.38*weight,.71,.24);
      hit(start+.0105,board,.99,.38*weight,.77,.13);
      felt(start+.002,.26*weight);
    }
    design(hit,place,felt);
    for(let i=track.length-1;i>=0;i--){
      const echo=(track[i-373]||0)*.035-(track[i-641]||0)*.021;
      track[i]=Math.tanh((track[i]+echo)*.58)*Math.min(1,(track.length-1-i)/480);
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
  // Alternate contact points, without increasing the volume on repeated taps.
  for(const [suffix,pitch] of [["",1],["2",.95],["3",1.046]]){
    await render("tap"+suffix,.089,.29,h=>{h(0,maple,pitch*1.14,.42,.51,.19);h(.006,walnut,.96,.53,.7,.12);});
    await render("tab"+suffix,.113,.35,(h,place)=>{place(0,pitch*.76,.62);h(.019,maple,1.08,.24,.68,.11);});
    await render("move"+suffix,.154,.74,(h,place)=>{place(0,pitch,1);h(.001,maple,1.05*pitch,.24,.75,.19);});
  }
  await render("lift",.082,.22,(h,_,felt)=>{
    felt(0,1.6);
    h(.002,walnut,1.16,.22,.62,.27);
  });
  await render("capture",.197,.82,(h,place,felt)=>{
    h(0,maple,1.24,.92,.89,.34);
    h(.012,walnut,1.04,.47,.74,.19);
    felt(.005,.88);
    place(.041,.81,1.25);
  });
  await render("castle",.257,.71,(_,place)=>{
    place(0,1.08,.91);
    place(.098,.78,1);
  });
  await render("bad",.201,.38,h=>{h(0,board,.89,.86,.78);h(.072,walnut,.65,.64,.98,.18);});
  await render("hint",.217,.34,h=>{h(0,maple,1.25,.7);h(.009,metal,1.04,.38,.81,.06);});
  await render("reward",.35,.49,h=>{h(0,walnut,1.22,.55);h(.026,metal,.84,.42,1,.08);h(.086,metal,1.25,.31,1.13,.07);});
  await render("chest",.53,.61,(h,place)=>{place(0,.69,.76);h(.071,maple,1.18,.74);h(.099,board,.94,.71);h(.161,metal,.84,.63,1.1,.09);h(.201,metal,1.22,.4);h(.245,metal,1.63,.32,1.22,.08);});
}
