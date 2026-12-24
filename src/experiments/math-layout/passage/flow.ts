import {readingBeats,smooth,stageAt,type Span} from "./corridor.ts";

const during=(p:number,start:number,end:number)=>smooth((p-start)/(end-start));

// The new passage receives attention from the preceding one. It stays
// current across the printed stop until the next sentence actually enters.
export function readingAt(spans:readonly Span[],move:number,travel:number,progress=stageAt(spans[move]!,travel).progress){
  const s=spans[move]!;
  // The words enter at a physical edge. After that, follow the operation
  // so moving the paper faster never releases the input mid-substitution.
  const {lead,settle}=readingBeats;
  const p=travel<=s.begin?lead*(travel-s.enter)/(s.begin-s.enter):
    travel<s.finish?lead+(1-lead-settle)*progress:1-settle*(1-travel)/(1-s.finish);
  const prose=s.crossing==="prose";
  const rail=during(p,0,prose ? .085 : .135),text=prose?rail:during(p,.035,.185);
  const last=move===spans.length-1;
  const release=last?during(p,.875,1):0;
  const passages=spans.map((_,i)=>{
    if(i===move)return {rail:rail-release,text:text-release};
    if(i===move-1)return {rail:1-rail,text:1-text};
    return {rail:0,text:0};
  });
  const notice=during(p,.10,.26)*(1-during(p,.755,.905));
  const distance=travel*s.length;
  // Stay above the words until the rising branch has come back down.
  const feather=s.crossing==="feather";
  const beside=during(distance,s.lead-1.15*s.em,s.lead-.55*s.em)*
    (1-during(distance,s.clear+.5*s.em,s.clear+s.below));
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
  return {
    measure(spans:Span[]){
      sections.forEach(({line},i)=>{
        const s=spans[i]!,next=spans[i+1];
        // A prose rail belongs to the space after this paragraph. Leave
        // the actual lines free to select and their links free to click.
        const prose=s.crossing==="prose";
        const top=prose?s.start+s.clear+.28*s.em:s.start;
        const bottom=prose&&next?s.end+next.lead-.28*s.em:s.end;
        line.style.top=(top-spans[0]!.start)+"px";
        line.style.height=(bottom-top)+"px";
      });
    },
    paint(frame:ReturnType<typeof readingAt>){
      sections.forEach(({passage,line},i)=>{
        const {text,rail}=frame.passages[i]!;
        passage.style.setProperty("--reading-ink",text*100+"%");
        line.style.setProperty("--rail-ink",rail*100+"%");
        line.style.opacity=frame.prose?"1":String(rail);
      });
    }
  };
}
