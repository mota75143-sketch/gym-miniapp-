import { z } from "zod";
import { product } from "./storage.js";
const line = z.string().trim().min(1).max(600);
export const outputs = {
  replace_exercise: z.object({ name: line.max(100), reason: line }),
  analyze_progress: z.object({ increase: line, plateau: line, adjust: line }),
  calculate_nutrition: z.object({ items: z.array(product).max(30) }),
};
export type Kind = keyof typeof outputs;
export type Result<K extends Kind> = z.infer<(typeof outputs)[K]> & {
  demo: boolean;
};
