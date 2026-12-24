// Render the index with the static article. Following a link is the only
// action that should fetch a lesson, reference renderer or benchmark.
type Link=readonly [label:string,href:string];
type Group=readonly [question:string,links:readonly Link[]];
const study=(label:string,route:string):Link=>[label,"course.html?view="+route];
const structure=(label:string,id:string)=>study(label,"structures&case="+id+"&at=450");
export const groups:readonly Group[]=[
  ["Can I read it at my own pace?",[
    ["From the start","passage.html"],["Briefly","passage.html?detail=brief#replace"],
    ["On paper","passage.html?motion=paper#check"],["Side by side","passage.html?edition=compare#check"],
    ["Close up","passage.html?edition=close#check"],["Longer first move","passage.html?distance-0=Generous&distance-1=Short&at=.42#replace"],
    study("Original lesson","substitute&order=fg&at=0")
  ]],
  ["Which symbols belong together?",[
    ["Inspect a moving copy","passage.html?at=.64#replace"],["Inside the square","passage.html#scope"],
    ["Two levels deep","passage.html#power"],["Where the rule stops","signed.html#conditions"],
    study("Tug an index","tug&at=450"),study("Separate the layers","depth&at=870"),study("Lift a nested base","depth&case=root&at=870")
  ]],
  ["Where does the space go?",[
    study("Release a sum","factor&at=375"),study("Compare the timing","clearance&case=same&at=500"),
    study("Four stacked fractions","clearance&case=four&compare=fixed&at=500"),
    study("Keep a vacancy","spacing&at=490"),study("Table to radical","transfer&at=520"),
    study("Graph to slope","transfer&route=slope&action=copy&at=520"),
    study("Graph to distance","transfer&route=distance&direction=reversed&at=520")
  ]],
  ["What moves with its parent?",[
    structure("Radical","radical"),structure("Matrix row","matrix"),structure("Fraction","fraction"),
    structure("Exponent","power"),structure("Summation limits","limits"),structure("Brace","brace"),
    structure("Absolute value","absolute"),structure("Balance","balance"),
    study("Split an integral","integral&at=315"),study("Final substitution","integral&at=900")
  ]],
  ["How should the type fit?",[
    study("Enclose x","enclose"),study("Enclose a nested call","enclose&input=nested"),
    study("Optical size and weight","optical&at=640"),
    study("Compare 80 expressions","same-input&set=all&px=27"),
    study("Display operators","same-input&set=operators&px=42&guides=1"),
    study("Hard cases","same-input&set=stress&contents=bounded&weight=regular&pairs=open#stress-long"),
    ["Original type sheet","./?set=operators"]
  ]],
  ["What stays on the page?",[
    study("Market shock","shock&at=450"),study("Program trace","code&x=2"),
    study("Move a product","code&case=edit&at=450"),study("Heap in two views","code&case=heap"),
    study("Commutative square","diagram&at=550"),study("Changing network","diagram&case=cards&at=550"),
    study("Products in blocks","matrix")
  ]],
  ["What can two views share?",[
    study("Five scales","scales&at=320"),study("SVG references","use&at=500"),
    study("256 cells","reuse&scope=row&at=500"),study("Prepared rewind","rewind&step=23500&mode=prepared"),
    study("Retained endpoints","rewind&step=23500&mode=endpoints"),study("Browser placements","rewind&step=23500&mode=browser")
  ]],
  ["What does this notation mean?",[
    study("A space in LaTeX","macros&case=space"),study("Ambiguous call","macros&case=open"),
    study("Fourier phase","objects&id=fourier.four&role=turn"),
    study("Hessian mixed term","objects&id=derivative.hessian&role=mixed&u=1"),
    study("Match an integral","tables&at=315"),
    study("Compare derivatives","tables&direction=derivative&b=2&pin=integral.3&at=500"),
    study("Two books","books&edition=integrals.1&role=linear&show=reason"),
    study("Earlier edition","books&edition=roots.1")
  ]],
  ["What can a teacher change?",[
    ["Edit the example","passage.html?edit=1#check"],["Show both factors","signed.html#check"],
    ["Assume squaring","passage.html?x=-3&square=assume#check"],
    ["Answer a new question","passage.html#practice"],study("Choose prerequisites","teaching"),
    ["Earlier lessons","course.html"],["Earlier studies","night.html"]
  ]]
];

export function comparisons(){
  return `<details id="comparisons" data-topic="All comparisons">
    <summary>All comparisons</summary>
    <p class="route">Start with the moving copy. Open <b>Inspect</b>, choose the second <i>x</i> and follow it back to the rule.
      Then compare the paper reading and try changing the input.</p>
    ${groups.map(([title,links])=>`<section><h3>${title}</h3><ul>${links.map(([label,href])=>
      `<li><a href="${href.replaceAll("&","&amp;")}">${label}</a></li>`).join("")}</ul></section>`).join("")}
  </details>`;
}
