// Local to the Prose first experiment. Only these bounded values can enter
// the geometry and the clock, including from shared links and saved slots.
const geometry={
  above:["Space above",1.1,.25,4,.05,"em"],
  below:["Space below",1.1,.25,4,.05,"em"],
  height:["Minimum stage",3.1,1.5,10,.1,"em"],
  inset:["Rail indent",1,0,3,.05,"em"],
  ends:["Rail end space",.3,0,1,.05,"em"],
  offset:["Equation offset",0,-3,3,.05,"em"],
  width:["Column width",34,16,48,1,"em"],
  band:["Reading line",50,30,70,1,"%"]
} as const;
const type={
  size:["Prose size",20,15,34,.5,"px"],
  weight:["Prose weight",300,200,500,25,""],
  grade:["Focus stroke",.24,0,.65,.01,"px"],
  leading:["Line height",1.35,1.05,1.8,.05,""],
  tracking:["Letter spacing",.012,-.03,.08,.001,"em"],
  scale:["Equation size",1.35,.9,2,.05,"×"],
  stroke:["Equation stroke",0,0,.9,.05,"px"]
} as const;
const focus={
  saturation:["Entry saturation",100,0,160,5,"%"],
  slide:["Entry shift",7,0,16,1,"px"],
  sweep:["Word sweep",65,0,100,5,"%"],
  focus:["Focus distance",1.8,0,4,.1,"em"],
  handoff:["Emphasis transfer",90,0,100,5,"%"],
  inactive:["Quiet prose",100,40,100,1,"%"],
  historyInk:["Settled equations",100,40,100,1,"%"],
  inner:["Inner halo",1.35,0,3,.05,"px"],
  outer:["Outer feather",.4,0,1.2,.025,"em"],
  strength:["Feather strength",92,0,100,1,"%"],
  dim:["Stage dimming",0,0,100,1,"%"]
} as const;
const timing={
  clear:["Motion clearance",.25,0,2,.05,"em"],
  departure:["Copy separation",1.25,0,3,.05,"em"],
  split:["Departure ease",18,0,30,1,"%"],
  restMs:["Time after midpoint",1200,200,3000,50,"ms"],
  prepare:["Preparation",1350,350,3000,50,"ms"],
  land:["Landing",440,100,1000,20,"ms"],
  speed:["Play speed",1,.25,3,.05,"×"],
  gain:["Drag sensitivity",1,.25,4,.05,"×"]
} as const;
export const treatments=["selective","whole","above","behind"] as const;
export type Treatment=typeof treatments[number];
export const faces=["roman","sans","display","bright","source","stix","geometric"] as const;
const presence={
  words:["Word spacing",.055,0,.22,.005,"em"],
  formula:["Math size",29,20,38,.5,"px"],
  lift:["Lift",80,0,105,1,"px"],
  light:["Raised math",100,55,100,1,"%"],
  base:["Resting math",86,55,100,1,"%"],
  voiceLight:["Focused prose",100,70,100,1,"%"],
  anticipation:["Read ahead",.85,0,1.6,.05,"em"],
  cover:["Prose feather",48,0,100,1,"%"]
} as const;
const depth={
  padding:["Stage padding",.48,0,2,.02,"em"],
  align:["Center alignment",0,0,100,1,"%"],
  indent:["Stage indent",2,0,5,.1,"em"],
  preview:["Read ahead",3.2,1,5,.1,"em"],
  shadow:["Stage shadow",88,0,100,1,"%"],
  spread:["Shadow softness",1.5,0,5,.1,"px"],
  railInk:["Active rail",80,40,100,1,"%"]
} as const;
const lighting={
  illumination:["Prose light",90,0,100,1,"%"],
  railGlow:["Rail light",88,0,100,1,"%"],
  lineSoft:["Line feather",8,0,24,.5,"px"],
  lineCover:["Line cover",62,0,100,1,"%"],
  broadSoft:["Passage feather",28,0,60,1,"px"],
  broadCover:["Passage cover",15,0,100,1,"%"],
  defocus:["Stage blur",1,0,6,.1,"px"]
} as const;
export const groups=[["Spacing",geometry],["Type",type],["Focus & feather",focus],["Motion",timing],["Lighting",lighting],["Stationary stage",depth],["Type & depth",presence]] as const;
export const ranges={...geometry,...type,...focus,...timing,...lighting,...depth,...presence};
export const colors={voice:"Active prose",quiet:"Quiet prose",math:"Math ink",rest:"Settled equations",thread:"Rail & input"};
export const palettes={
  "Parchment":["#ffffff","#929eb1","#eacb99","#c3ab8b","#b1bfd3"],
  "Dark manuscript":["#ffffff","#747f94","#a6ceff","#8299bb","#ffe1a3"],
  "Luminous paper":["#080a10","#717684","#194986","#536786","#9f3917"],
  "Oxford":["#292826","#66625d","#244d83","#506787","#a63f25"],
  "Manuscript red":["#38302b","#685f5a","#852f40","#84545f","#27598c"],
  "Blueprint":["#213b56","#586776","#994522","#875743","#294e90"],
  "Indigo":["#252427","#635e68","#49438a","#615e82","#a0412b"],
  "Ink and graphite":["#203550","#596879","#272727","#54555b","#214d87"],
  "Manuscript":["#704534","#786055","#17283d","#475a70","#99431c"],
  "Technical":["#222222","#63656b","#254da0","#455e8b","#973515"],
  "Burgundy":["#802d40","#775c65","#30343a","#585860","#a12d47"],
  "Slate":["#405f78","#5e6c79","#171717","#505159","#1b598a"]
} as const;
export const manuscripts={
  Midnight:{paper:"#101522",ink:"#e4e8f1",voice:"#ffffff",quiet:"#8996ad",thread:"#bac7dd",idle:"#343d51",accent:"#f2c995"},
  Graphite:{paper:"#17191e",ink:"#e6e5e3",voice:"#ffffff",quiet:"#92959e",thread:"#c7c7cb",idle:"#373a42",accent:"#ebc7a5"},
  Paper:{paper:"#faf8f3",ink:"#302e2a",voice:"#100f0d",quiet:"#716c65",thread:"#49443e",idle:"#d8d3c9",accent:"#884326"},
  Observatory:{paper:"#10171f",ink:"#e3e7ef",voice:"#f8faff",quiet:"#8798a9",thread:"#7894a9",idle:"#344352",accent:"#ffc89d"},
  Violet:{paper:"#141421",ink:"#e3e7ef",voice:"#ffffff",quiet:"#9693ac",thread:"#918aa9",idle:"#39374e",accent:"#f6c68e"}
} as const;
export type Manuscript=keyof typeof manuscripts;
export function isManuscript(value:unknown):value is Manuscript{
  return typeof value==="string"&&Object.hasOwn(manuscripts,value);
}
export function manuscriptColors(theme:Manuscript){
  const {voice,quiet,ink,thread}=manuscripts[theme];
  // Preserve the two experimental color comparisons on existing links.
  if(theme==="Observatory")return {theme,voice,quiet,math:"#85c8f4",rest:"#689abc",thread};
  if(theme==="Violet")return {theme,voice,quiet,math:"#c0adf5",rest:"#9788c6",thread};
  return {theme,voice,quiet,math:ink,rest:quiet,thread};
}
export type Values={theme:Manuscript}&Record<keyof typeof ranges,number>&Record<keyof typeof colors,string>&{linked:boolean;roman:boolean;triangle:boolean;face:typeof faces[number];treatment:Treatment};
export function palette(values:readonly string[]){
  return Object.fromEntries(Object.keys(colors).map((key,i)=>[key,values[i]!]));
}
export type Paper="rails"|"dark"|"light"|"desk"|"line";
export function settings(raw:string|null,quiet=false,paper?:Paper):Values{
  let source:unknown;
  try{source=JSON.parse(raw??"{}");}catch{source={};}
  const get=(key:string):unknown=>source&&typeof source==="object"&&Object.hasOwn(source,key)?Reflect.get(source,key):undefined;
  const linked=quiet||get("linked")!==false;
  const choice=(key:string)=>typeof get(key)==="boolean"?get(key):quiet;
  const style:Record<string,number> = quiet?
    {leading:1.65,tracking:0,weight:400,size:21,scale:1.18,inset:0,inner:1.8,outer:.55,strength:100,focus:.85,prepare:2500,land:300,split:12,grade:0,sweep:0,slide:0}:{};

  if(paper)Object.assign(style,{inset:1.05,inner:1.5,outer:.4,focus:.72,ends:.16});
  if(paper==="desk")Object.assign(style,{width:24,size:20,scale:1.4,height:5.8,above:1.75,below:1.75,
    inset:.9,prepare:1550,focus:1.15,illumination:0,railGlow:0,land:100,restMs:650});
  if(paper==="line"||paper==="rails")Object.assign(style,{width:23,size:20,words:.025,align:0,
    inset:.8,indent:1,base:100,focus:1.05,cover:66,shadow:56,spread:.8,illumination:0,railGlow:0});
  if(paper==="line")Object.assign(style,{leading:1.6,tracking:.01,height:7.8,above:1.5,below:1.5,formula:27,prepare:1600,land:1000,railInk:62});
  const name=get("theme"),theme=isManuscript(name)?name:"Midnight";
  if(paper==="rails")Object.assign(style,{leading:1.75,tracking:.025,height:9,above:2,below:2,ends:.45,land:420,prepare:1650,railInk:100});
  const face=faces.find(v=>v===get("face"))??(paper==="rails"&&get("roman")===undefined?"source":choice("roman")?"roman":"sans");
  const treatment=paper==="rails"?"behind":treatments.find(v=>v===get("treatment"))??(paper==="line"?"behind":"selective");
  const result:Record<string,unknown>={theme,linked,roman:face!=="sans",triangle:choice("triangle"),face,treatment};
  for(const [key,[,base,min,max,step]] of Object.entries(ranges)){
    const n=get(linked&&key==="below"?"above":key);
    result[key]=typeof n==="number"&&Number.isFinite(n)?
      Number((min+step*Math.round((Math.min(max,Math.max(min,n))-min)/step)).toFixed(4)):style[key]??base;
  }
  if(paper==="rails"&&typeof get("formula")!=="number")result["formula"]=readingFormula(Number(result["size"]));
  const inks=paper==="rails"?manuscriptColors(theme):palette(
    paper==="desk"?["#ffffff","#85848b","#e9c58c","#ab9377","#fff0cb"]:
    paper==="line"?palettes.Parchment:paper==="dark"?palettes["Dark manuscript"]:
    paper==="light"?palettes["Luminous paper"]:quiet?palettes.Oxford:palettes["Ink and graphite"]);
  for(const key of Object.keys(colors)){
    const base=Reflect.get(inks,key);
    const ink=get(key);
    result[key]=typeof ink==="string"&&/^#[0-9a-f]{6}$/i.test(ink)?ink:base;
  }
  if(!complete(result))throw new Error("Incomplete layout controls");
  return result;
}
function complete(v:Record<string,unknown>):v is Values{
  return isManuscript(v["theme"])&&faces.some(f=>v["face"]===f)&&treatments.some(t=>v["treatment"]===t)&&typeof v["roman"]==="boolean"&&typeof v["triangle"]==="boolean"&&typeof v["linked"]==="boolean"&&Object.keys(ranges).every(k=>Number.isFinite(v[k]))&&
    Object.keys(colors).every(k=>typeof v[k]==="string");
}
export function readingFormula(size:number){
  const [,,low,high,step]=ranges.formula;
  return Math.min(high,Math.max(low,Math.round(size*1.35/step)*step));
}
export function encode(values:Values,quiet=false,paper?:Paper){
  const defaults=settings(paper==="rails"?JSON.stringify({theme:values.theme}):null,quiet,paper);
  if(paper==="rails")defaults.formula=readingFormula(values.size);
  return JSON.stringify(Object.fromEntries(Object.entries(values).filter(([key,value])=>
    key==="theme"&&values.theme!=="Midnight"||value!==Reflect.get(defaults,key)||key==="below"&&!values.linked)));
}
