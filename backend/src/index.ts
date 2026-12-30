import { Hono } from "hono";
import type { Env } from "./types";
import authRoutes from "./routes/auth";
import apiRoutes from "./routes/api";

const app = new Hono<{ Bindings: Env }>();
app.route("/api/auth", authRoutes);
app.route("/api", apiRoutes);
app.onError((err, c) => { console.error(err); return c.json({ error: "INTERNAL_ERROR", chi_tiet: String(err?.message ?? err) }, 500); });
app.get("*", (c) => c.env.ASSETS.fetch(c.req.raw));

import { xuLyHangDoi } from "./lib/gmail";
import { tuGomTheoLich } from "./routes/dotDuyet";

// Cron moi phut: gui mail den han trong hang doi (routes/mail.ts, lib/gmail.ts)
export default {
  fetch: app.fetch,
  async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(xuLyHangDoi(env).then((k) => { if (k.gui || k.loi) console.log("hang doi mail", JSON.stringify(k)); }).catch((e) => console.error("cron mail", e)));
    // TDH-059 phan 12b: tu gom dot duyet sua DT 16:00 thu Sau + ngay 25
    ctx.waitUntil(tuGomTheoLich(env).then((k) => { if (k) console.log("tu gom dot", k.ma, k.so_phieu); }).catch((e) => console.error("cron gom dot", e)));
  },
};
