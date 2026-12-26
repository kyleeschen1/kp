// Keep pigment names here so SVG and the article resolve the same ink.
// Scene roles decide which pigments to use.
export const pigments={
  graphite:"#242526",parchment:"#D5D2C8",muted:"#ABB2AA",pewter:"#939B93",
  structure:"#767E78",grid:"#414743",brass:"#BCA47A",peak:"#D9C29A",
  sage:"#658373",sageInk:"#9DB7A5",steel:"#71899E",steelInk:"#A4BCD0",
  clay:"#B18D7D",clayInk:"#C7A493"
} as const;
export const stageColors=Object.entries(pigments).map(([key,color])=>"--"+key+":"+color).join(";");
