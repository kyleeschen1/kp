import { LayoutGap } from "../layout-values.ts";
import { number } from "../night/dom.ts";
import { checkLesson,type LessonSource } from "./lesson.ts";
import { free,horizon,type Spring } from "./orbit.ts";
import { damped } from "./damped.ts";
import { forced } from "./forced.ts";
import { coupled } from "./coupled.ts";
import type { Contrast,Option } from "./prediction.ts";

const quantity=(x:number,unit:string)=>number(x,4)+" "+unit;
const tick=(seconds:number)=>Math.round(1000*seconds/horizon);
const sign=(x:number)=>x>0?"Right":x<0?"Left":"Neither";
function options(question:string,tests:string,correct:Option,a:Option,b:Option,at=0):Contrast & {at:number}{
  return {question,tests,correct,alternatives:[a,b],at};
}

export function predict(input:LessonSource){
  const {release:s,level,goal}=checkLesson(input);
  const motion=free(s),start=motion.at(0);
  const {omega,period}=motion;
  const k=s.rateNPerM,x=s.startM,v=s.speedMPerS;
  const center=x===0;
  switch(goal){
    case "observe":{
      const direction=sign(start.restoring);
      const choices:Option[]=[
        ["Left","A leftward pull occurs when the mass is on the right of the center."],
        ["Right","A rightward pull occurs when the mass is on the left of the center."],
        ["Neither","The spring is relaxed only at the center. Zero velocity alone says nothing about the force."]
      ];
      const [a,b]=choices.filter(([label])=>label!==direction);
      return options("Which way does the spring pull at release?","Identify the direction of the force.",
        [direction,center?"At the center the spring is relaxed, even when the mass is already moving.":"The pull points toward the center. The initial velocity can point either way."],a!,b!);
    }
    case "force":{
      const t=center ? .2 : 0;
      const f=motion.at(t);
      const n=(value:number)=>quantity(value,"N");
      return options(`At a displacement of ${quantity(f.x,"m")}, what force does the spring exert?`,"Use the sign and units of the spring law.",
        [n(f.restoring),`Multiply the displacement by −${k} N/m. The negative sign returns the mass toward zero.`],
        [n(-f.restoring),"That sign points away from the relaxed position. An ideal spring resists displacement."],
        ["0 N","The force can be nonzero even if the velocity vanishes."],tick(t));
    }
    case "energy":{
      const speed=motion.amplitude*omega;
      const value=(n:number)=>quantity(n,"m/s");
      // The phase gives a center crossing even with an initial push.
      const phase=Math.atan2(v/omega,x);
      const crossing=((phase+Math.PI/2+Math.PI)%Math.PI)/omega;
      return options("What is the greatest speed on this frictionless track?","Connect kinetic and elastic energy.",
        [value(speed),`At the center all ${quantity(start.total,"J")} are kinetic. The speed there is √(v₀² + kx₀²/m).`],
        [value(0),"Zero speed occurs at a turning point, where the spring stores all the energy."],
        [value(speed*Math.sqrt(2)),"This speed would require twice the available energy. Each term in the energy has a factor of one half."],tick(crossing));
    }
    case "rate":{
      const t=center ? .2 : 0;
      const f=motion.at(t),unit=(n:number)=>quantity(n,"m/s²");
      return options(`Where the position curve has height ${quantity(f.x,"m")}, what is the slope of the velocity curve?`,"Read the second derivative.",
        [unit(f.a),`The slope is acceleration. Use a = −kx/m with k/m = ${number(k/s.massKg,4)} s⁻².`],
        [unit(-f.a),"That slope would accelerate the mass away from equilibrium."],
        [unit(0),"A horizontal tangent on the position graph says that velocity is zero. The velocity graph has its own slope."],tick(t));
    }
    case "frequency":{
      const seconds=(t:number)=>quantity(t,"s");
      return options("How long does one full cycle take?","Distinguish period from angular frequency.",
        [seconds(period),"One cycle advances the phase by 2π. Divide that angle by √(k/m)."],
        [seconds(period/2),"After half a cycle both displacement and velocity have reversed sign."],
        [seconds(1/omega),"That is the time for one radian. A cycle contains 2π radians."],tick(period/2));
    }
    case "solution":{
      const distance=(n:number)=>quantity(n,"m");
      const result=motion.at(period/4).x;
      const alternate:Option= v===0
        ?[distance(x),"That was the initial displacement. The cosine term vanishes one quarter of a cycle later."]
        :[distance(-v/omega),"The sine is positive at π/2. Reversing the sign would reverse the initial velocity."];
      const other:Option= v===0
        ?[distance(-x),"A sign reversal of the initial position takes half a cycle for release from rest."]
        :[distance(0),"Zero follows for a release from rest. An initial push leaves a sine term."];
      return options("Where is the mass a quarter period after release?","Use both initial values.",
        [distance(result),`Cosine vanishes at π/2 and sine equals one. The remaining coefficient v₀/ω is ${distance(v/omega)}.`],
        alternate,other,tick(period/4));
    }
    case "loss":{
      const law=damped(s,.2),after=law.at(2);
      const plain=level==="observe";
      return options(plain?"After adding light drag, how do successive turning distances from the center compare?":
        "With damping ratio 0.2, how does the mechanical energy after 2 s compare with its starting value?",
        plain?"Compare the turning points.":"Account for drag.",
        ["Smaller",plain?"Drag takes energy each time the mass moves. The turning points draw closer to the center.":
          `Drag opposes velocity. Mechanical energy falls from ${quantity(start.total,"J")} to ${quantity(after.total,"J")}.`],
        ["Unchanged","An ideal spring returns what it stores. Drag transfers some mechanical energy to the surroundings."],
        ["Larger","A force would have to supply extra energy. This system has no external drive."],tick(2));
    }
    case "drive":{
      const law=forced(s,0,1,1);
      const wanted=quantity(law.frequency,"rad/s");
      const plain=level==="observe"||level==="energy"||level==="calculus";
      return options("Remove drag. At what rate should a periodic force push for sustained resonant growth?","Identify a frequency match.",
        [plain?"Once per natural cycle":wanted,"The push repeats at the natural frequency. Its contribution grows with time in the undamped model."],
        [plain?"Twice per natural cycle":quantity(omega*2,"rad/s"),"A half cycle reverses velocity. An identical push then can undo earlier work."],
        [plain?"Once every two cycles":quantity(omega/2,"rad/s"),"That is half the natural frequency. The force and velocity drift out of step."],tick(6));
    }
    case "modes":{
      const pair=coupled(s,3);
      const plain=level!=="engineering"&&level!=="equation";
      return options("Two identical masses are connected by a 3 N/m spring. Which pattern has the higher natural frequency?",
        "Compare the two collective motions.",
        ["Opposite motion",plain?"The middle spring provides extra restoring force when the masses separate or approach.":
          `Opposite motion has angular frequency √((k + 2κ)/m) ≈ ${number(pair.opposite.w,4)} rad/s. Together they move at ${number(pair.same.w,4)} rad/s.`],
        ["Moving together","When both displacements agree, the middle spring stays relaxed."],
        ["The two are equal","They become equal when the middle stiffness is zero. The connection here has a positive stiffness."],tick(1.5));
    }
  }
}

export function differentRelease(s:Spring,variant:number):Spring{
  if(!Number.isSafeInteger(variant)||variant<1)throw new LayoutGap("variant","Start with the first new example.");
  const signChange=s.startM>0?-1:1;
  const factor=(1+(variant%4));
  const massKg=s.massKg===2?1:2;
  // Changing the mass and stiffness by the same factor would leave the
  // period unchanged, letting a memorized answer survive the transfer.
  const rateNPerM=[6,8,10].find(k=>k!==s.rateNPerM&&k*s.massKg!==s.rateNPerM*massKg)!;
  return {
    massKg,rateNPerM,
    startM:signChange*factor/10,
    speedMPerS:(variant%2?1:-1)*factor/10
  };
}
