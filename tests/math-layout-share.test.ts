import { test } from "node:test";
import assert from "node:assert/strict";
import { fromFragment,packetLink,parseSource } from "../src/experiments/math-layout/course/lesson-packet.ts";
import { suggested } from "../src/experiments/math-layout/course/lesson.ts";
import { bookFrom } from "../src/experiments/math-layout/course/lesson-pages.ts";
import { predict } from "../src/experiments/math-layout/course/spring-questions.ts";
import { LayoutGap } from "../src/experiments/math-layout/layout-values.ts";

test("an exchange contains only reproducible choices, identical samples, and an identical prediction",()=>{
  const source={...suggested("drive","engineering"),at:731};
  for(const view of ["lesson","read","share","practice"] as const){
    const url=new URL(packetLink(source,view),"https://example.org/course.html");
    assert.equal(url.searchParams.has("steps"),false);
    const back=fromFragment(url.hash);
    assert.deepEqual(back,source);
    assert.deepEqual(predict(back),predict(source));
    const reader=bookFrom(back);
    for(const [i,page] of bookFrom(source).pages.entries()){
      assert.equal(reader.pages[i]?.link,page.link);
      assert.equal(reader.pages[i]?.value(5.848),page.value(5.848));
    }
  }
});
test("reject incompatible, unknown, repeated, out of range and malformed inputs at the packet boundary",()=>{
  const source=suggested(),raw=JSON.stringify(source);
  for(const input of [null,"",0,[],{}, {...source,teacher:"A"}, {...source,version:2},
    {...source,at:"241"}, {...source,level:null},{...source,goal:"constructor"},
    {...source,steps:["observe","<script>"]},{...source,steps:[null]},
    {...source,release:{...source.release,rateNPerM:"2"}},
    {...source,release:{...source.release,startM:.013}},
    {...source,release:{...source.release,units:"cm"}}])
      assert.throws(()=>parseSource(JSON.stringify(input)),LayoutGap);
  for(const key of ['"version":1','"ver\\u0073ion":1'])
    assert.throws(()=>parseSource("{"+key+","+raw.slice(1)),/only once/);
  assert.throws(()=>parseSource(raw.replace('"steps":','"__proto__":')),LayoutGap);
  assert.throws(()=>fromFragment("#%3"),LayoutGap);
  assert.throws(()=>fromFragment(""),LayoutGap);
  assert.throws(()=>parseSource(" ".repeat(4097)),LayoutGap);
});
