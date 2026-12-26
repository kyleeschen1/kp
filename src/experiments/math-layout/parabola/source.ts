import {constant,divide,power,variable} from "../../../math/expression.ts";
import {pigments} from "../basis/palette.ts";

export const quadratic=divide(power(variable("x"),2),constant(2));
export const palette={
  paper:pigments.graphite, grid:"#363839", axis:"#858684", measure:"#999A97",
  ink:pigments.parchment, guide:pigments.steel, focus:pigments.brass
};
