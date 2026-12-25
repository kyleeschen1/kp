import {readingBeats,smooth,stageAt,type Span} from "./corridor.ts";

const during=(p:number,start:number,end:number)=>smooth((p-start)/(end-start));

// The new passage receives attention from the preceding one. It stays
// current across the printed stop until the next sentence actually enters.
export function readingAt(spans:readonly Span[],move:number,travel:number,progress=stageAt(spans[move]!,travel).progress,focus=1,anticipation=0){
  const s=spans[move]!;
  if(s.fixed?.enclosed){
    const {top,bottom}=s.fixed,y=s.start+travel*s.length;
    const read=Math.min(anticipation*s.em,(top-s.start)*.4);
    const edge=Math.max(1,Math.min(focus*s.em,(top-s.start)*.5));
    const incoming=during(y,top-read-edge,top-read);
    const crossing=incoming*(1-during(y,bottom,s.begin*s.length+s.start));
    const notice=during(progress,0,.24)*(1-during(progress,.7,1));
    const passages=spans.map((_,i)=>{
      const amount=i===move?incoming:i===move-1?1-incoming:0;
      return {rail:amount,text:amount};
    });
    return {passages,notice,crossing,beside:0,working:true,prose:true};
  }
  if(s.fixed?.radius){
    const edge=Math.max(1,focus*s.em)/s.length;
    if(s.fixed.steps){
      const visible=s.fixed.steps==="actions";
      const crossing=visible?during(travel,0,Math.min(.18,edge*2/(1+anticipation)))*(1-during(travel,s.finish,1)):0;
      // Give the words the first fifth. Transfer attention back to the
      // two bound inputs as the instruction clears the baseline.
      const prepared=during(travel,.2,s.begin);
      const text=crossing*(1-.2*prepared-.28*during(travel,s.begin,s.finish));
      return {passages:spans.map((_,i)=>i===move?{rail:crossing,text}:{rail:0,text:0}),
        crossing,notice:crossing*prepared*(1-progress),beside:0,working:true,prose:true};
    }
    const ready=Math.max(s.begin*.35,s.begin-anticipation*s.em/s.length);
    const enter=during(travel,Math.max(0,ready-edge),ready);
    const exit=during(travel,s.finish,Math.min(1,s.finish+edge));
    const crossing=enter-exit;
    // The approaching words get priority. As the result emerges, return
    // attention to the equation while the line remains lit through clearance.
    const ink=crossing*(1-.35*during(progress,.18,.48)-.22*during(progress,.68,1));
    const passages=spans.map((_,i)=>({text:i===move?ink:0,rail:i===move?crossing:0}));
    return {passages,notice:crossing*(1-during(progress,.35,.82)),crossing,beside:0,working:true,prose:true};
  }
  if(s.crossing==="lit"){
    const distance=travel*s.length;
    const edge=Math.max(1,focus*s.em);
    const gap=s.length-s.clear;
    const enter=move===0?during(distance,s.lead-Math.min(edge,s.lead*.5),s.lead):1;
    const exit=move===spans.length-1?0:during(distance,s.length-Math.min(edge,gap*.35),s.length);
    const lit=enter-exit;
    const passages=spans.map((_,i)=>{
      const text=i===move?lit:i===move+1?exit:0;
      return {rail:text,text};
    });
    // Keep a single draggable hit target even where the ink is hidden.
    const ramp=Math.min(.55*s.em,gap*.2);
    const emerges=during(distance,s.clear,s.clear+ramp);
    const vanishes=during(distance,s.lead-ramp,s.lead);
    const next=move<spans.length-1?during(distance,s.length-ramp,s.length):0;
    // Reading ahead changes focus early. The pointer only disappears
    // where the actual line of type passes it, including at a shared edge.
    const y=s.start+distance;
    const crossing=s.fixed?
      during(y,s.fixed.top-ramp,s.fixed.top)*(1-during(y,s.fixed.bottom,s.fixed.bottom+ramp))+
        (s.end===spans[move+1]?.fixed?.top?next:0):
      vanishes*(1-emerges)+next;
    const notice=during(distance,s.lead,s.clear)*(1-during(progress,.7,1));
    return {passages,notice,crossing,beside:0,working:travel>s.enter&&travel<1,prose:true};
  }
  if(s.crossing==="quiet"){
    const distance=travel*s.length;
    const edge=Math.max(1,Math.min(focus*s.em,(s.enter-s.origin)*s.length*.7,(s.clear-s.lead)*.4));
    const receive=during(distance,s.lead-edge,s.lead);
    const leave=during(distance,s.clear-edge,s.clear);
    // Keep the thought current through its demonstration. Only the pointer
    // changes material at the last line, then the next thought takes over.
    const passages=spans.map((_,i)=>{
      const text=i===move?receive:i===move-1?1-receive:0;
      return {rail:text,text};
    });
    const notice=during(distance,s.lead,s.clear)*(1-during(progress,.72,1));
    return {passages,notice,crossing:receive*(1-leave),beside:0,working:travel>s.enter&&travel<s.midpoint,prose:true};
  }
  // The words enter at a physical edge. After that, follow the operation
  // so moving the paper faster never releases the input mid-substitution.
  const {lead,settle}=readingBeats;
  const p=travel<=s.begin?lead*(travel-s.enter)/(s.begin-s.enter):
    travel<s.finish?lead+(1-lead-settle)*progress:1-settle*(1-travel)/(1-s.finish);
  const prose=s.crossing==="prose";
  const entry=Math.min(.22,Math.max(.001,lead*focus*s.em/((s.begin-s.enter)*s.length)));
  const rail=during(p,0,prose?entry:.135),text=prose?during(p,0,entry*1.6):during(p,.035,.185);
  const last=move===spans.length-1;
  const release=last?during(p,.875,1):0;
  const passages=spans.map((_,i)=>{
    if(i===move)return {rail:rail-release,text:text-release};
    if(i===move-1)return {rail:1-rail,text:1-text};
    return {rail:0,text:0};
  });
  const notice=during(p,prose ? .04 : .10,prose ? .19 : .26)*(1-during(p,.755,.905));
  const distance=travel*s.length;
  // Stay above the words until the rising branch has come back down.
  const feather=s.crossing==="feather";
  const beside=during(distance,s.lead-1.15*s.em,s.lead-.55*s.em)*
    (1-during(distance,s.clear+Math.min(.5*s.em,s.below*.5),s.clear+s.below));
  const crossing=prose?rail*(1-during(distance,s.clear,s.clear+s.below)):feather?during(distance,s.lead-1.65*s.em,s.lead+.25*s.em)*
    (1-during(progress,.68,.96)):during(distance,s.lead-1.35*s.em,s.lead+.35*s.em)*
    (1-during(distance,s.clear-.25*s.em,s.clear+1.45*s.em));
  // The middle line is still the live expression at exact coincidence.
  // Only the two ends of the whole proof return paint to the paper.
  const working=(move>0||travel>0)&&(!last||travel<1);
  return {passages,notice,crossing,beside,working,prose};
}

export function readingRail(rail:HTMLElement,passages:HTMLElement[]){
  const sections=passages.map(passage=>{
    const line=document.createElement("i");
    line.dataset["passage"]=passage.id;
    rail.prepend(line);
    return {passage,line};
  });
  const opening=document.createElement("i");
  opening.dataset["passage"]="question";
  rail.prepend(opening);
  const question=document.querySelector<HTMLElement>("#question")!;
  return {
    measure(spans:Span[],ends:number){
      const first=spans[0]!;
      opening.hidden=first.crossing!=="lit"||!!first.fixed?.radius;
      if(first.fixed?.radius){
        question.style.setProperty("--reading-ink","0%");
        return;
      }
      if(!opening.hidden){
        const lead=first.fixed?first.fixed.top-first.fixed.railStart:first.lead;
        const gap=Math.min(ends*first.em,lead*.2);
        opening.style.top=gap+"px";
        opening.style.height=(lead-2*gap)+"px";
      }
      sections.forEach(({line},i)=>{
        const s=spans[i]!,next=spans[i+1];
        // A prose rail belongs to the space after this paragraph. Leave
        // the actual lines free to select and their links free to click.
        const prose=s.crossing==="prose";
        if(s.crossing==="lit"){
          const y=s.fixed?.bottom??s.start+s.clear;
          const length=(s.fixed?.railEnd??s.end)-y;
          const gap=Math.min(ends*s.em,length*.2);
          line.style.top=(y+gap-(first.fixed?.railStart??first.start))+"px";
          line.style.height=(length-2*gap)+"px";
          return;
        }
        const top=prose?s.start+s.clear+Math.min(ends*s.em,(s.length-s.clear)*.85):s.start;
        const bottom=prose&&next?s.end+next.lead-Math.min(ends*s.em,next.lead*.85):s.end;
        line.style.top=(top-spans[0]!.start)+"px";
        line.style.height=Math.max(1,bottom-top)+"px";
      });
    },
    paint(frame:ReturnType<typeof readingAt>,travel:number,move:number){
      if(!opening.hidden){
        const amount=(1-frame.passages.reduce((total,p)=>total+p.text,0))*100+"%";
        opening.style.setProperty("--rail-ink",amount);
        question.style.setProperty("--reading-ink",amount);
      }
      sections.forEach(({passage,line},i)=>{
        const {text,rail}=frame.passages[i]!;
        passage.style.setProperty("--reading-ink",text*100+"%");
        line.style.setProperty("--rail-ink",rail*100+"%");
        if(frame.prose){
          passage.style.setProperty("--arrival",String(text));
          line.style.setProperty("--advance",(i===move?travel:i<move?1:0)*100+"%");
        }
        line.style.opacity=frame.prose?"1":String(rail);
      });
    }
  };
}
