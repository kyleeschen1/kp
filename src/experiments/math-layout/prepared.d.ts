declare module "virtual:kp-prepared-slot" {
  const plan: ReturnType<typeof import("./slot-motion.ts").slotPlan>;
  export default plan;
}
