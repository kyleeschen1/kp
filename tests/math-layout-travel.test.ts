import test from "node:test";
import assert from "node:assert/strict";
import {span,stageAt,type Crossing} from "../src/experiments/math-layout/passage/corridor.ts";
import {onNewPaper,suspendPose} from "../src/experiments/math-layout/passage/position.ts";
import {elevationAt} from "../src/experiments/math-layout/passage/lift.ts";
import {readingAt} from "../src/experiments/math-layout/passage/flow.ts";
import {quietClock} from "../src/experiments/math-layout/passage/quiet-clock.ts";
import {settings,encode,manuscripts} from "../src/experiments/math-layout/passage/tuning.ts";
import {manuscript} from "../src/experiments/math-layout/passage/manuscript.ts";
import {duration,durationOf,timeOf,atTime,heightOf,atHeight,resume,writePosition,fromLink} from "../src/experiments/math-layout/passage/travel.ts";

function page(width:number,crossing:Crossing="under"){
  const band=400,top=340,centers=[380,700+width,1020+width*2];
  const spans=centers.slice(0,2).map((start,i)=>span(start,centers[i+1]!,start+300,40,band,800,20,80,crossing));
  return {top,band,centers,spans};
}
test("reading distance moves the handoff without retiming either operation",()=>{
  for(const g of [page(200),page(750),page(200,"lift"),page(750,"lift"),page(90,"feather"),page(750,"feather"),page(90,"prose"),page(750,"prose"),page(90,"flow"),page(200,"flow"),page(750,"flow")]){
    for(let ms=0;ms<=duration;ms+=5){
      const at=atTime(g,ms);
      assert.ok(Math.abs(timeOf(g,at)-ms)<1e-8);
      assert.ok(Math.abs(timeOf(g,atHeight(g,heightOf(g,at)))-ms)<1e-8);
    }
    for(const [i,s] of g.spans.entries()){
      const time=(n:number)=>timeOf(g,{move:i,travel:n});
      assert.ok(Math.abs(time(s.finish)-time(s.begin)-(i===0?2400:1350))<1e-10);
    }
  }
});

test("compact and generous rails seek the same substitution and keep the input in focus",()=>{
  const compact=page(90,"flow"),long=page(750,"flow");
  for(const [g,next] of [[compact,long],[long,compact]] as const){
    let previous=-Infinity;
    for(let ms=0;ms<=duration;ms+=11){
      const at=atTime(g,ms),y=heightOf(g,at);
      assert.ok(y>previous);
      previous=y;
      const i=at.move,s=g.spans[i]!,other=next.spans[i]!;
      const url=new URL("https://example.invalid");
      writePosition(url,g,at,"step");
      const restored=fromLink(url,i,other)!;
      assert.ok(Math.abs(restored.travel-onNewPaper(s,other,at.travel))<1e-9);
      assert.ok(Math.abs(stageAt(other,restored.travel).progress-at.progress!)<1e-9);
      const before=readingAt(g.spans,i,at.travel),after=readingAt(next.spans,i,restored.travel);
      assert.ok(Math.abs(before.notice-after.notice)<1e-9);
      assert.ok(Math.abs(before.passages[i]!.text-after.passages[i]!.text)<1e-9);
    }
  }
});
test("continuous rail transfers attention on entry, keeps the middle and releases both ends",()=>{
  const {spans}=page(315,"flow");
  const s=spans[1]!;
  const read=(p:number)=>readingAt(spans,1,s.enter+p*(1-s.enter));
  assert.deepEqual(readingAt(spans,0,1),readingAt(spans,1,0));
  assert.equal(readingAt(spans,0,0).working,false);
  assert.equal(readingAt(spans,1,0).working,true);
  assert.equal(readingAt(spans,1,1).working,false);
  assert.deepEqual(read(0).passages,[{rail:1,text:1},{rail:0,text:0}]);
  const first=read(.025).passages[1]!;
  assert.ok(first.rail>0&&first.text===0);
  for(const key of ["text","rail"] as const){
    const pair=read(.08).passages.map(p=>p[key]);
    assert.ok(pair.every(v=>v>0&&v<1));
    assert.equal(pair[0]!+pair[1]!,1);
  }
  assert.ok(read(.22).notice>0);
  assert.equal(stageAt(s,s.enter+.22*(1-s.enter)).progress,0);
  assert.equal(read(.93).notice,0);
});

test("continuous rail keeps paper speed continuous at the holds and unequal join",()=>{
  const g=page(110,"flow");
  const center=g.centers[1]!;
  g.centers[2]=center+980;
  g.spans[1]=span(center,center+980,center+490,40,g.band,800,20,300,"flow");
  const height=(ms:number)=>heightOf(g,atTime(g,ms));
  for(const [i,s] of g.spans.entries())for(const travel of [0,s.begin,s.finish,1]){
    const t=timeOf(g,{move:i,travel}),d=.01;
    const before=(height(t)-height(t-d))/d,after=(height(t+d)-height(t))/d;
    assert.ok(Math.abs(after-before)<.0001);
    if(t>0&&t<duration)assert.ok(before>0&&after>0);
  }
});

test("a manual release rebases at the pointer and native scroll resumes monotonically in either direction",()=>{
  for(const g of [page(500),page(90,"flow"),page(90,"feather"),page(90,"prose")])
  for(const offset of [-390,0,350])for(const ms of [500,2100,4080,6100]){
    const at=atTime(g,ms);
    let prior=-1;
    for(let delta=-1000;delta<=1000;delta++){
      const next=resume(g,at,delta,offset);
      const time=timeOf(g,next);
      assert.ok(time>=prior-1e-8);
      if(!delta)assert.ok(Math.abs(time-ms)<1e-8);
      prior=time;
    }
  }
});
for(const crossing of ["under","lift","flow","feather","prose"] as const)test("deep links keep holds and motion distinct at another length · "+crossing,()=>{
  const small=page(200,crossing),wide=page(780,crossing);
  for(let ms=0;ms<=duration;ms+=7){
    const at=atTime(small,ms);
    const url=new URL("https://example.invalid");
    writePosition(url,small,at,"section");
    assert.equal(url.searchParams.get("stage")??"under",crossing);
    const restored=fromLink(url,at.move,wide.spans[at.move]!)!;
    for(const [i,p] of [[small,at],[wide,restored]] as const){
      const actual=stageAt(i.spans[p.move]!,p.travel);
      assert.ok(Math.abs(actual.progress-at.progress!)<1e-10);
      assert.ok(Math.abs(actual.visibility-stageAt(small.spans[at.move]!,at.travel).visibility)<1e-10);
    }
  }
  assert.equal(fromLink(new URL("https://example.invalid/?at=NaN"),1,wide.spans[1]!),undefined);
  assert.equal(fromLink(new URL("https://example.invalid/?at=0&hold=lift."),1,wide.spans[1]!),undefined);
});
test("a raised equation changes continuously over the sentence and switches views at the same instant",()=>{
  const lift=page(200,"lift").spans[0]!,under=page(780).spans[0]!;
  assert.ok(lift.begin<lift.lead/lift.length&&lift.finish>lift.clear/lift.length);
  for(const [src,dst] of [[lift,under],[under,lift]] as const){
    let previous=0;
    for(let i=0;i<=1000;i++){
      const t=i/1000,travel=onNewPaper(src,dst,t);
      assert.ok(travel>=previous);
      assert.ok(Math.abs(onNewPaper(dst,src,travel)-t)<1e-10);
      assert.ok(Math.abs(stageAt(dst,travel).progress-stageAt(src,t).progress)<1e-10);
      assert.equal(stageAt(lift,t).visibility,t>0&&t<1?1:0);
      previous=travel;
    }
  }
});
test("a suspended question retains its manual offset independently of the operation and viewport size",()=>{
  const a=page(280),b=page(950);
  for(const offset of [-115,0,190])for(let t=0;t<duration;t+=9){
    const current=atTime(a,t);
    const top=heightOf(a,current)-a.band-offset;
    const resume=suspendPose(a,current,top,900);
    assert.deepEqual(resume(a,900).position,current);
    assert.ok(Math.abs(resume(a,900).scroll-top)<1e-8);
    const next=resume(b,675);
    assert.equal(next.position.progress,current.progress);
    assert.ok(Math.abs(heightOf(b,next.position)-next.scroll-b.band-offset*.75)<1e-8);
    assert.ok(Math.abs(timeOf(b,next.position)-t)<1e-8);
  }
});

test("a landed line has one owner in either direction, including the shared stop",()=>{
  const g=page(100,"prose"),tune=settings(null);
  const frame=(move:number,t:number)=>{
    const s=g.spans[move]!;
    return manuscript(s,move,t,s.start+t*s.length,tune);
  };
  for(const move of [0,1]){
    for(let i=0;i<=100;i++){
      const page=frame(move,i/100);
      assert.equal(page.record(move).present,true);
      assert.equal(page.record(move+1).present,i===100);
      assert.equal(page.copy>0,i>0&&i<100);
    }
    assert.equal(frame(move,1).y,g.centers[move+1]);
  }
  for(const i of [0,1,2])assert.deepEqual(frame(0,1).record(i),frame(1,0).record(i));
});

test("independent preparation and landing lengths keep the short rail reversible",()=>{
  for(const lead of [350,3000])for(const land of [100,1000]){
    const g={...page(90,"prose"),timing:{lead,land}};
    let prior=-1;
    for(let t=0;t<=durationOf(g);t+=8){
      const p=atTime(g,t);
      assert.ok(heightOf(g,p)>prior);
      prior=heightOf(g,p);
      assert.ok(Math.abs(timeOf(g,p)-t)<1e-7);
    }
  }
});

test("saved looks are bounded and preserve independent whitespace and ink",()=>{
  assert.deepEqual(settings("invalid"),settings(null));
  const v=settings(JSON.stringify({above:2,below:.5,linked:false,thread:"#81003f",weight:-2,dim:600,math:"red;"}));
  assert.equal(v.weight,200);
  assert.equal(v.dim,100);
  assert.equal(v.math,settings(null).math);
  assert.equal(v.thread,"#81003f");
  assert.equal(v.below,.5);
  assert.deepEqual(settings(encode(v)),v);
  assert.equal(settings('{"above":3}').below,3);
});

function quietPage(wrap:number){
  const first=span(0,120+wrap+60,120+wrap,30,400,800,20,120,"quiet",25,
    {source:60,target:180+wrap});
  const join=first.end;
  const last=span(join,join+60+wrap+140,join+60+wrap,30,400,800,20,60,"quiet",25,
    {source:join,target:join+60+wrap+70});
  const spans=[first,last];
  return {spans,top:0,band:400,centers:[60,join,last.end-70],quiet:quietClock(spans,settings(null,true))};
}
test("quiet rail reserves both outer halves, departs at prose and docks at the midpoint",()=>{
  const g=quietPage(94);
  const tune=settings(null,true);
  for(const [i,s] of g.spans.entries()){
    const sample=(t:number)=>manuscript(s,i,t,s.start+t*s.length,tune);
    const ms=(t:number)=>timeOf(g,{move:i,travel:t});
    assert.equal(sample(s.enter).copy,0);
    assert.ok(sample(s.enter+.01).copy>0);
    assert.equal(stageAt(s,s.clear/s.length).progress,0);
    assert.ok(stageAt(s,(s.clear+.1)/s.length).progress>0);
    assert.equal(sample(s.midpoint).copy,0);
    assert.ok(sample(s.midpoint).record(i+1).present);
    assert.equal(ms(s.enter)-ms(s.origin),tune.restMs);
    assert.equal(ms(s.begin)-ms(s.enter),tune.prepare);
    assert.equal(ms(s.finish)-ms(s.begin),i?1350:2400);
    assert.equal(ms(s.midpoint)-ms(s.finish),tune.land);
    assert.equal(readingAt(g.spans,i,s.midpoint).passages[i]!.text,1);
  }
  const last=g.spans[1]!;
  assert.equal(durationOf(g)-timeOf(g,{move:1,travel:last.midpoint}),tune.restMs);
});

test("quiet motion retraces each hold, including a resized first and last half",()=>{
  const g=quietPage(81),wide=quietPage(173);
  let y=-1;
  for(let t=0;t<=durationOf(g);t+=7){
    const at=atTime(g,t);
    assert.ok(heightOf(g,at)>y);
    y=heightOf(g,at);
    assert.ok(Math.abs(timeOf(g,at)-t)<1e-6);
    const url=new URL("https://example.invalid");
    writePosition(url,g,at,"reading");
    const fresh=wide.spans[at.move]!;
    const back=fromLink(url,at.move,fresh)!;
    assert.ok(Math.abs(onNewPaper(g.spans[at.move]!,fresh,at.travel)-back.travel)<1e-8);
  }
});

function illuminatedPage(wrap:number){
  const join=240+wrap,end=join+120+wrap;
  const spans=[
    span(0,join,120+wrap,30,400,800,20,120,"lit",24,{source:60,target:join-60}),
    span(join,end,join+wrap,30,400,800,20,0,"lit",24,{source:join-60,target:end-60})
  ];
  return {spans,centers:[60,join,end],top:0,band:400,quiet:quietClock(spans,settings(null,true,"dark"))};
}

test("each lit paragraph owns its rail until the next trigger and leaves exactly one result",()=>{
  const {spans}=illuminatedPage(60);
  const tune=settings(null,true,"dark");
  for(const [i,s] of spans.entries()){
    const pose=(t:number)=>manuscript(s,i,t,s.start+t*s.length,tune);
    const read=readingAt(spans,i,(s.enter+s.begin)/2);
    assert.equal(read.crossing,1);
    assert.deepEqual(read.passages[i],{text:1,rail:1});
    assert.equal(stageAt(s,s.begin).progress,0);
    const center=(s.target-s.start)/s.length;
    assert.ok(Math.abs(stageAt(s,center).progress-.5)<1e-9);
    assert.equal(readingAt(spans,i,center).crossing,0);
    assert.ok(stageAt(s,.999).progress<1);
    assert.equal(pose(.999).record(i+1).present,false);
    assert.equal(pose(.999).copy,1);
    assert.equal(pose(1).y,s.target);
    assert.equal(pose(1).copy,0);
    assert.equal(pose(1).record(i+1).present,true);
  }
  assert.equal(spans[0]!.target,spans[1]!.source);
  assert.deepEqual(readingAt(spans,0,1),readingAt(spans,1,0));
});

test("lit positions survive rewind and shared links after rewrapping either paragraph",()=>{
  const g=illuminatedPage(60),phone=illuminatedPage(133);
  let y=Infinity;
  for(let ms=durationOf(g);ms>=0;ms-=7){
    const at=atTime(g,ms),height=heightOf(g,at);
    assert.ok(height<y);
    y=height;
    assert.ok(Math.abs(timeOf(g,atHeight(g,height))-ms)<1e-6);
    const url=new URL("https://example.invalid");
    writePosition(url,g,at,"reading");
    const fresh=phone.spans[at.move]!;
    const back=fromLink(url,at.move,fresh)!;
    assert.ok(Math.abs(onNewPaper(g.spans[at.move]!,fresh,at.travel)-back.travel)<1e-8);
  }
});

test("read ahead lights the next instruction before the pointer passes under its words",()=>{
  const tune=settings(null,true,"desk");
  const spans=[
    span(90,320,180,55,400,800,20,30,"lit",20,{source:90,target:300},
      {top:180,bottom:220,railStart:0,railEnd:380}),
    span(320,520,380,55,400,800,20,0,"lit",20,{source:300,target:520},
      {top:380,bottom:420,railStart:220,railEnd:620})
  ];
  const g={spans,top:0,band:400,centers:[90,320,520],quiet:quietClock(spans,tune)};
  assert.deepEqual(readingAt(spans,0,1),readingAt(spans,1,0));
  for(const [i,s] of spans.entries()){
    const ready=readingAt(spans,i,s.enter);
    assert.deepEqual(ready.passages[i],{text:1,rail:1});
    assert.equal(ready.crossing,0);
    assert.equal(stageAt(s,s.begin).progress,0);
    const crossing=(s.fixed!.top+20-s.start)/s.length;
    assert.equal(readingAt(spans,i,crossing).crossing,1);
    assert.ok(stageAt(s,crossing).progress>0);
    assert.equal(readingAt(spans,i,1).crossing,0);
  }
  for(let ms=durationOf(g);ms>0;ms-=13){
    const at=atTime(g,ms);
    assert.ok(Math.abs(timeOf(g,atHeight(g,heightOf(g,at)))-ms)<1e-6);
  }
});

test("each crossing lifts and returns the same inputs on a reversible clock",()=>{
  const tune=settings(null,true,"line");
  assert.equal(tune.treatment,"behind");
  for(const p of [0,.5,1]){
    assert.deepEqual(elevationAt("selective",p),{front:false,lift:0});
    assert.deepEqual(elevationAt("whole",p),{front:false,lift:0});
  }
  for(const start of [0,.5]){
    const amount=(t:number)=>elevationAt("selective",start+t);
    assert.deepEqual(amount(.25),{front:true,lift:1});
    for(let i=0;i<=50;i++){
      const t=i/200;
      assert.ok(Math.abs(amount(t).lift-amount(.5-t).lift)<1e-10);
      if(i)assert.ok(amount(t).lift>=amount((i-1)/200).lift);
      assert.deepEqual(elevationAt("behind",start+t),{front:false,lift:0});
      assert.deepEqual(elevationAt("above",start+t),{front:true,lift:0});
    }
  }
  const custom=settings('{"face":"bright","treatment":"whole","size":24}',true,"line");
  assert.deepEqual(settings(encode(custom,true,"line"),true,"line"),custom);
});

test("fixed line progress spans only contact through clearance, even with wrapped words",()=>{
  const tune=settings(null,true,"line");
  const build=(wrap:number,radius:number)=>{
    const length=wrap+2*radius+90;
    const spans=[0,length].map(start=>{
      const top=start+45+radius,bottom=top+wrap;
      return span(start,start+length,bottom,radius,400,800,20,0,"lit",20,
        {source:start,target:start+length},{top,bottom,railStart:start,railEnd:start+length,radius});
    });
    return {spans,top:0,band:400,centers:[0,length,2*length],quiet:quietClock(spans,tune)};
  };
  const g=build(33,54),phone=build(80,74);
  for(const page of [g,phone]){
    for(const [i,s] of page.spans.entries()){
      const t=(y:number)=>(y-s.start)/s.length;
      const {top,bottom,radius}=s.fixed!;
      for(const p of [0,.01,.25,.5,.9,.99,1]){
        const y=top-radius!+p*(bottom-top+2*radius!);
        assert.ok(Math.abs(stageAt(s,t(y)).progress-p)<1e-10);
      }
      assert.equal(stageAt(s,t(top-radius!-1)).progress,0);
      assert.equal(stageAt(s,t(bottom+radius!+1)).progress,1);
      const ms=(travel:number)=>timeOf(page,{move:i,travel});
      assert.equal(ms(s.finish)-ms(s.begin),i?1350:2400);
      assert.equal(ms(1)-ms(s.finish),tune.land);
      const attention=(travel:number)=>readingAt(page.spans,i,travel,undefined,tune.focus,tune.anticipation).passages[i]!.text;
      assert.equal(attention(s.begin-.1*s.em/s.length),1);
      assert.ok(attention(s.finish)<attention(s.begin));
    }
    assert.deepEqual(readingAt(page.spans,0,1),readingAt(page.spans,1,0));
  }
  for(let ms=durationOf(g);ms>=0;ms-=17){
    const at=atTime(g,ms),next=phone.spans[at.move]!;
    const link=new URL("https://example.invalid");
    writePosition(link,g,at,"reading");
    const restored=fromLink(link,at.move,next)!;
    // A link preserves the operation or fraction of blank space. The
    // easing into a taller crossing has a different speed on the new page.
    assert.ok(Math.abs(timeOf(g,at)-ms)<1e-6);
    assert.ok(Math.abs(restored.travel-onNewPaper(g.spans[at.move]!,next,at.travel))<1e-8);
    assert.ok(Math.abs(stageAt(next,restored.travel).progress-at.progress!)<1e-8);
  }
  assert.throws(()=>span(0,180,120,60,400,800,20,0,"lit",20,
    {source:0,target:180},{top:60,bottom:120,railStart:0,railEnd:180,radius:65}),/clear the fixed line/);
});

test("action reading holds give the operation a clear baseline and keep the settled answer still",()=>{
  const make=(height:number,steps:"actions"|"continuous")=>{
    const end=432+height;
    return span(0,end,108+height,78,400,800,20,0,"lit",78,{source:0,target:end},
      {top:108,bottom:108+height,railStart:0,railEnd:end,radius:78,steps});
  };
  const short=make(32,"actions"),wrapped=make(140,"actions"),unbroken=make(1,"continuous");
  assert.equal(short.begin,.35);
  assert.equal(short.finish,.75);
  assert.equal(unbroken.begin,0);
  assert.equal(unbroken.finish,1);
  assert.ok(wrapped.begin*wrapped.length>=wrapped.clear+20);
  assert.equal(onNewPaper(short,wrapped,.15)*wrapped.length,.15*short.length);
  for(const s of [short,wrapped,unbroken]){
    const clock=quietClock([s],settings(null,true,"line"));
    for(let i=0;i<=100;i++){
      const travel=i/100,at=stageAt(s,travel);
      if(travel<=s.begin)assert.equal(at.progress,0);
      if(travel>=s.finish)assert.equal(at.progress,1);
      const t=clock.timeOf({move:0,travel});
      assert.ok(Math.abs(clock.atTime(t).travel-travel)<1e-9);
      for(const next of [short,wrapped,unbroken])
        assert.ok(Math.abs(stageAt(next,onNewPaper(s,next,travel)).progress-at.progress)<1e-9);
    }
  }
});

test("enclosing manuscript links preserve type, size overrides and ink",()=>{
  for(const theme of ["Midnight","Paper","Graphite"] as const){
    for(const size of [15,20,24,28,32,34]){
      const preset=settings(JSON.stringify({theme,size}),true,"rails");
      assert.equal(preset.math,manuscripts[theme].ink);
      assert.equal(preset.formula,Math.max(20,Math.min(38,Math.round(size*1.35*2)/2)));
      for(const change of [{},{math:"#a9b8ff",face:"roman",formula:27},{formula:25.5,leading:1.6,tracking:.01}]){
        const values=settings(JSON.stringify({theme,size,...change}),true,"rails");
        assert.deepEqual(settings(encode(values,true,"rails"),true,"rails"),values);
      }
    }
  }
  assert.equal(settings('{"theme":"unknown"}',true,"rails").theme,"Midnight");
  assert.equal(settings('{"theme":"Violet"}',true,"rails").math,"#c0adf5");
  assert.equal(settings(null,true,"line").leading,1.6);
});

test("enclosing rails share a settled equation while the next sentence passes",()=>{
  const spans=[0,1].map(i=>{
    const source=i*300,target=source+300;
    return span(source,target,source+170,90,400,800,20,0,"lit",24,{source,target},
      {railStart:source-130,railEnd:target+130,top:source+130,bottom:source+170,enclosed:true});
  });
  const first=spans[0]!,next=spans[1]!;
  assert.deepEqual(readingAt(spans,0,1),readingAt(spans,1,0));
  assert.equal(readingAt(spans,0,1).passages[0]!.rail,1);
  assert.equal(readingAt(spans,1,.5).passages[1]!.text,1);
  assert.equal(stageAt(next,.5).progress,0);
  assert.equal(stageAt(next,194/300).progress,0);
  assert.ok(first.finish<1);
  assert.equal(stageAt(first,first.finish).progress,1);
  const values=settings('{"theme":"Violet","math":"#a9b8ff","treatment":"above"}',true,"rails");
  assert.equal(values.treatment,"behind");
  assert.deepEqual(settings(encode(values,true,"rails"),true,"rails"),values);
  const clock=quietClock(spans,values);
  for(let t=0;t<clock.duration;t+=23)
    assert.ok(Math.abs(clock.timeOf(clock.atTime(t))-t)<1e-8);
});
