import { defineConfig, loadEnv, type Connect } from "vite";
import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import handler from "./api/ai";
import food from "./api/food";
import avatar from "./api/avatar";
const middleware =
  (run: typeof handler, limit = 80000): Connect.NextHandleFunction =>
  async (req, res) => {
    let raw = "";
    try {
      req.setEncoding("utf8");
      for await (const part of req) {
        raw += part;
        if (raw.length > limit) {
          res.writeHead(413).end();
          return;
        }
      }
      await run(Object.assign(req, { body: JSON.parse(raw || "{}") }), res);
    } catch {
      res.writeHead(400).end();
    }
  };
export default defineConfig(({ mode }) => {
  Object.assign(
    process.env,
    loadEnv(mode, process.cwd(), ["AI_", "TELEGRAM_", "OFF_"]),
  );
  return {
    optimizeDeps: { include: ["three", "@zxing/library"] },
    plugins: [
      react(),
      tailwind(),
      {
        name: "local-api",
        configureServer(s) {
          s.middlewares.use("/api/food", middleware(food));
          s.middlewares.use("/api/ai", middleware(handler));
          s.middlewares.use("/api/avatar", middleware(avatar, 3800000));
        },
        configurePreviewServer(s) {
          s.middlewares.use("/api/food", middleware(food));
          s.middlewares.use("/api/ai", middleware(handler));
          s.middlewares.use("/api/avatar", middleware(avatar, 3800000));
        },
      },
    ],
  };
});
