declare module "virtual:kp-prepared-slot" {
  const plan: ReturnType<typeof import("./slot-motion.ts").slotPlan>;
  export default plan;
}
declare module "virtual:kp-mono-original" {
  const value: import("./prepared-formula.ts").PreparedFormula;
  export default value;
}
declare module "virtual:kp-mono-repeated" {
  const value: import("./prepared-formula.ts").PreparedFormula;
  export default value;
}
