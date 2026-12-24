import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";

export type Cell=string|{math:Notation;note?:string};
export type ReferenceRow={
  id:string;name:string;cells:readonly Cell[];
  claim:string;
  trap:readonly [claim:string,reason:string];
  recall:{column:number;role?:string;prompt:string};
  link?:readonly [name:string,href:string];
};
export type Reference={id:string;columns:readonly string[];rows:readonly ReferenceRow[]};

export function checkReference(data:Reference){
  if(!data.id||!data.columns.length||!data.rows.length)throw new LayoutGap(data.id,"Name the table and its columns and rows.");
  const ids=new Set<string>();
  for(const row of data.rows){
    if(ids.has(row.id)||!row.id||!row.name)throw new LayoutGap(data.id,"Use distinct named rows.");
    if(row.cells.length!==data.columns.length)throw new LayoutGap(row.id,"Give each column one reading.");
    const cell=row.cells[row.recall.column];
    if(!cell||!row.recall.prompt||!row.claim||!row.trap[0]||!row.trap[1])
      throw new LayoutGap(row.id,"Supply an explanation, a contrast and a named recall target.");
    if(row.recall.role&&typeof cell==="string")throw new LayoutGap(row.id,"Choose a mathematical cell for this role.");
    ids.add(row.id);
  }
  return data;
}

export function practiceUrl(table:string,row:string,reverse=false){
  return "?"+new URLSearchParams({view:"drills",table,row,...reverse?{direction:"reverse"}:{}});
}

export function selectedRow(data:Reference,id:string){
  const row=data.rows.find(r=>r.id===id);
  if(!row)throw new LayoutGap(id,"Choose a row of "+data.id+".");
  return row;
}
