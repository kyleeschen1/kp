declare module "virtual:kp-exchanges" {
  const value: import("./studies/exchanges.ts").Packet;
  export default value;
}
declare module "virtual:kp-spring-lesson" {
  const data: import("./course/prepared-book.ts").PreparedBook;
  export default data;
}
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
