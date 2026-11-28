import cors from "cors";
import express from "express";
import type { Application } from "express";
import { toNodeHandler } from "better-auth/node";
import { auth as authFromLib } from "./lib/auth";

import auth from "./middleware/auth";
import { UserRole } from "./middleware/auth";
import { authRouter } from "./modules/auth/auth.routes";
import { CategoryRouter } from "./modules/category/category.routes";

const app: Application = express();

app.use(
  cors({
    origin: process.env.APP_URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use("/api/auth", authRouter);

app.all("/api/auth/{*any}", toNodeHandler(authFromLib));

app.use("/api/category", CategoryRouter)
export default app;
