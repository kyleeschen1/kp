import {SECTION_IDS} from "../../../animation-player/section-model.ts";
import {initialSectionView,prepareSaddleSection,sampleSaddleSection} from "../../../animation-player/section-source.ts";
import {sectionGraph,sectionPaths} from "../../../animation-player/section-projection.ts";
import type {SectionPlaybackSnapshot} from "../../../animation-player/section-playback.ts";
import {projectGraphPoints3DToWebGLScreen} from "../../../rendering/graph-webgl.ts";

export function sectionSource(y:number){
  return prepareSaddleSection({kind:"kp.saddle-section.v1",id:"saddle",y,denominator:4});
}
export function sectionSample(y:number,inspection:number):SectionPlaybackSnapshot{
  const prepared=sectionSource(y),view={...initialSectionView,inspection};
  return {source:prepared.source,view,status:"idle",frame:sampleSaddleSection(prepared,view)};
}
export function projectedSection(state:SectionPlaybackSnapshot){
  const {y,denominator}=state.source;
  const graph=sectionGraph(state,420,420);
  const anchors=projectGraphPoints3DToWebGLScreen(graph,[{x:3.64,y,z:0},{x:0,y,z:3.64}]);
  return {paths:sectionPaths(graph,y,state.frame.heightOffset,denominator),anchors};
}
export function sectionMarkup(math:(variable:string)=>string){
  const drawing=(flat:boolean)=>{
    const state=sectionSample(1,flat?1:0);
    const {paths,anchors}=projectedSection(state);
    return `<figure class="pair">
      <figcaption>${flat?"Plane · SVG":'<span id="medium">Section · SVG</span>'}</figcaption>
      <div class="drawing" role="img" data-entity="${SECTION_IDS.curve}" aria-label="${flat?"Face-on":"Oblique"} section at y = 1">
        <svg aria-hidden="true" viewBox="0 0 420 420" fill="none">
          <path class="major" d="${paths.grid}"/>
          <path class="boundary" opacity="${state.frame.context}" d="${paths.outline}"/>
          <path class="axes" d="${paths.axes}"/>
          <path class="cut" d="${paths.curve}"/>
        </svg>
        ${flat?"":'<canvas aria-hidden="true" hidden></canvas>'}
        ${anchors.map((p,i)=>`<span class="tick" aria-hidden="true" style="left:${p.x/4.2}%;top:${p.y/4.2}%">${math(i?"z":"x")}</span>`).join("")}
      </div>
    </figure>`;
  };
  return `<section id="saddle" aria-labelledby="saddle-title">
    <div class="heading">
      <h2 id="saddle-title">A section of a saddle</h2>
      <div class="formula" data-entity="${SECTION_IDS.equation}">${math("surface")}</div>
    </div>
    <div class="slice-tools" hidden>
      <label>Slice <input type="range" id="slice" min="-3" max="3" step=".05" value="1"><output for="slice"></output></label>
      <label>Turn <input type="range" id="turn" min="0" max="100" step="1" value="0"><output for="turn"></output></label>
      <button id="inspect">Face on</button>
    </div>
    <div class="pairings">${drawing(false)}${drawing(true)}</div>
    <p>Fix ${math("y")} to cut a parabola from the surface. Viewed straight on, the two curves coincide.</p>
    <p id="gpu-status" role="status" hidden></p>
  </section>`;
}
