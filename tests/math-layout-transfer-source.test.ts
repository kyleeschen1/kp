import test from "node:test";
import {strict as assert} from "node:assert";
import {article,fromAddress,links,original,parseArticle,practice,revision,signedExample,writeSource}
  from "../src/experiments/math-layout/passage/source.ts";
import {carry,valueMotion} from "../src/experiments/math-layout/passage/value-motion.ts";
import {inputs} from "../src/experiments/math-layout/passage/definition.ts";
import {compositionPage} from "../src/experiments/math-layout/passage/page.ts";
import {ink} from "../src/experiments/math-layout/face/box.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {splitMs,distributionMs} from "../src/experiments/math-layout/lesson-time.ts";

const url=()=>new URL("http://localhost/passage.html?detail=brief&at=.75#square");
test("a change of input and assumed skill regenerates the article and a fresh problem from the same binding",()=>{
  const revisions=new Set<string>();
  for(const x of inputs)for(const show of [true,false]){
    const s=article(x,show),out=links(s),v=x+1,answer=v*v+v;
    const raw=JSON.stringify(s);
    assert.deepEqual(parseArticle(raw),s);
    const typed=writeSource(url(),s);
    assert.deepEqual(fromAddress(typed),s);
    assert.equal(typed.searchParams.get("at"),".75");
    assert.equal(typed.hash,"#square");
    const lesson=new URL(out.reading,url());
    assert.deepEqual(fromAddress(lesson,lesson.pathname==="/signed.html"?signedExample:original),s);
    const html=compositionPage(s);
    assert.ok(html.includes(encodeURIComponent(raw)));
    assert.ok(html.includes(out.code.replace("&","&amp;"))&&html.includes(out.order.replaceAll("&","&amp;")));
    assert.ok(html.includes('<strong>'+answer+'</strong>'));
    assert.ok(html.includes('<strong>'+(x*x+x+1)+'</strong>'));
    assert.equal(html.includes("meaning-of-square"),show);
    const task=practice(s);
    assert.notEqual(task.next,x);
    const t=task.next+1,r=t**2+t;
    assert.equal(task.grade(t,r).kind,"correct");
    assert.equal(task.grade(t+1,r).kind,"inner");
    assert.equal(task.grade(t,r+1).kind,"outer");
    assert.throws(()=>task.grade(NaN,r),LayoutGap);
    assert.ok(html.includes(task.task));
    assert.ok(!html.includes(task.grade(t,r).feedback));
    revisions.add(revision(s));
  }
  assert.equal(revisions.size,20);
});

test("only a supported complete reading may replace a lesson",()=>{
  for(const v of [{input:3.5},{input:"1"},{input:-5},{version:2},{assumes:[]},{assumes:["squaring"]},
    {assumes:["arithmetic","vectors"]},{assumes:["arithmetic","arithmetic"]},{script:"run"}]){
    assert.throws(()=>parseArticle(JSON.stringify({...original,...v})),LayoutGap);
  }
  for(const v of ["","{}"," ".repeat(5000),JSON.stringify(original).replace('"input":','"input":5,"input":')])
    assert.throws(()=>parseArticle(v),LayoutGap);
  for(const q of ["x=1&x=2","square=explain&square=assume","x=3.14159","x=","square=auto"]){
    const v=url();v.search=q;
    assert.throws(()=>fromAddress(v),LayoutGap);
  }
});

test("new explanations receive one additional copy interval, transfer only shared operations and replay exactly",()=>{
  for(const x of inputs){
    const short=valueMotion(article(x)),long=valueMotion(article(x,true));
    assert.deepEqual(short.intervals,[splitMs,distributionMs+splitMs,splitMs]);
    assert.equal(long.duration-short.duration,distributionMs);
    for(const a of [short,long]){
      const b=a===short?long:short;
      const t=x+1,v=t<0?"("+t+")":String(t);
      const read=a.stops.map(({p},i)=>{
        const marks=a.plan.sample(p).filter(m=>m.opacity>0);
        assert.deepEqual(marks.map(m=>m.key).sort(),[...a.plan.states[i]!.marks.keys()].sort());
        return marks.map(m=>a.plan.material.get(m.key)!.mark.symbol).join("");
      });
      assert.deepEqual(read,["f(g("+x+"))","f("+t+")",v+"2+"+v,...(a===long?[v+"×"+v+"+"+v]:[]),t*t+"+"+v,String(t*t+t)]);
      for(const {p,id} of a.stops){
        const shared=b.stops.find(step=>step.id===(id==="factors"?"power":id))!;
        assert.ok(Math.abs(carry(a,b,p)-shared.p)<1e-12);
        assert.equal(carry(a,a,p),p);
      }
      const before=a.plan.sample(.506);
      a.plan.sample(1);a.plan.sample(0);
      assert.deepEqual(a.plan.sample(.506),before);
      assert.throws(()=>a.plan.sample(-1),LayoutGap);
    }
    const duringProduct=(long.stops[2]!.p+long.stops[3]!.p)/2;
    assert.equal(carry(long,short,duringProduct),short.stops[2]!.p);
  }
});

test("signed copies clear all unrelated ink at every reachable numerical slider tick",()=>{
  for(const x of inputs)for(const show of [false,true]){
    const {plan}=valueMotion(article(x,show));
    for(let i=0;i<=3000;i++){
      const frame=plan.sample(i/3000).filter(m=>m.opacity>0);
      assert.ok(frame.length);
      const bounds=frame.map(m=>{
        assert.ok(m.sx===m.sy&&m.sy>0&&m.opacity<=1);
        const rect=ink({...plan.material.get(m.key)!.mark,x:m.x,y:m.y,size:m.sy});
        assert.ok(rect.left>=-plan.width/2&&rect.right<=plan.width/2&&rect.top>=-plan.rise&&rect.bottom<=plan.depth);
        return {...rect,part:m.part};
      });
      for(const [j,a] of bounds.entries())for(let k=0;k<j;k++){
        const b=bounds[k]!;
        if(a.part===b.part)continue;
        if(Math.min(a.right-b.left,b.right-a.left,a.bottom-b.top,b.bottom-a.top)>0)
          assert.fail([x,show,i,a.part,b.part].join(" "));
      }
    }
  }
});
