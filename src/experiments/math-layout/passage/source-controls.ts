import {LayoutGap} from "../layout-values.ts";
import {button,number} from "../night/dom.ts";
import {article,explainsSquare,links,parseArticle,practice,question,signedExample,type ArticleSource} from "./source.ts";

function format(s:ArticleSource){
  return `{
  "version": ${s.version},
  "input": ${s.input},
  "assumes": ${JSON.stringify(s.assumes)}
}`;
}

export function editing(panel:HTMLElement,holder:HTMLElement,current:()=>ArticleSource,apply:(s:ArticleSource)=>void){
  const open=button(panel,"Edit lesson",()=>toggle(holder.hasAttribute("hidden")));
  holder.id="teacher";
  open.setAttribute("aria-controls",holder.id);
  holder.innerHTML=`<form>
    <label for="article-source">Example source</label>
    <p>Choose a whole input from −4 to 5. Both readings assume signed arithmetic. Remove “squaring” to explain the two factors.</p>
    <textarea id="article-source" rows="5" maxlength="4096" spellcheck="false"></textarea>
    <div class="presets"></div>
    <div class="apply"><button type="submit">Apply to the article</button><a>Open the student reading</a></div>
    <p class="result" aria-live="polite"></p>
  </form>`;
  const field=holder.querySelector("textarea")!;
  const link=holder.querySelector("a")!;
  const message=holder.querySelector<HTMLElement>(".result")!;
  const presets=holder.querySelector<HTMLElement>(".presets")!;
  function toggle(show:boolean){
    holder.hidden=!show;
    open.setAttribute("aria-expanded",String(show));
    open.textContent=show?"Close editor":"Edit lesson";
  }
  function pending(){
    link.hidden=true;
    field.removeAttribute("aria-invalid");
    message.textContent="Apply this draft to change the reading.";
  }
  function show(s:ArticleSource){
    field.value=format(s);
    field.removeAttribute("aria-invalid");
    link.href=links(s).reading;
    link.hidden=false;
    message.textContent="Current reading · x = "+number(s.input)+" · "+(explainsSquare(s)?"Show the two factors.":"Assume squaring.");
  }
  function fill(s:ArticleSource){field.value=format(s);pending();}
  button(presets,"Try −3 with factors",()=>fill(signedExample));
  button(presets,"Change the prerequisite",()=>{
    try{
      const s=parseArticle(field.value);
      fill(article(s.input,!explainsSquare(s)));
    }catch(error){reject(error);}
  });
  button(presets,"Reset draft",()=>show(current()));
  function reject(error:unknown){
    if(!(error instanceof LayoutGap))throw error;
    field.setAttribute("aria-invalid","true");
    link.hidden=true;
    message.textContent=error.path+" · "+error.message+" The article still uses "+number(current().input)+".";
  }
  field.oninput=pending;
  holder.querySelector("form")!.onsubmit=event=>{
    event.preventDefault();
    let s:ArticleSource;
    try{s=parseArticle(field.value);}catch(error){reject(error);return;}
    apply(s);
  };
  toggle(new URL(location.href).searchParams.get("edit")==="1");
  return {show};
}

function whole(value:string){
  const raw=value.trim().replace(/^−/,"-");
  if(!/^[+-]?\d+$/.test(raw))throw new LayoutGap("answer","Use a whole number in each box.");
  return Number(raw);
}
export function exercise(section:HTMLElement,s:ArticleSource){
  section.innerHTML=question(s);
  const holder=section.querySelector<HTMLElement>(".answer")!;
  holder.innerHTML=`<form autocomplete="off">
    <label>Input to f <input type="text" maxlength="12" required></label>
    <label>Result <input type="text" maxlength="12" required></label>
    <button type="submit">Check</button></form>
    <p class="response" role="status"></p>`;
  const {grade}=practice(s);
  const [inner,out]=holder.querySelectorAll("input");
  const response=holder.querySelector<HTMLElement>(".response")!;
  const form=holder.querySelector("form")!;
  form.oninput=()=>response.replaceChildren();
  form.onsubmit=event=>{
    event.preventDefault();
    try{
      const {go,feedback}=grade(whole(inner!.value),whole(out!.value));
      response.textContent=feedback+" ";
      const a=document.createElement("a");
      a.href="#"+go;
      a.textContent=go==="square"?"See the square":go==="replace"?"See the two uses":"Review the worked example";
      response.append(a);
    }catch(error){
      if(!(error instanceof LayoutGap))throw error;
      response.textContent=error.message;
    }
  };
}
