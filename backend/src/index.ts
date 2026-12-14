import { Hono } from "hono";
import type { Env } from "./types";
import authRoutes from "./routes/auth";
import apiRoutes from "./routes/api";

const app = new Hono<{ Bindings: Env }>();
app.route("/api/auth", authRoutes);
app.route("/api", apiRoutes);
app.onError((err, c) => { console.error(err); return c.json({ error: "INTERNAL_ERROR", chi_tiet: String(err?.message ?? err) }, 500); });
app.get("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
