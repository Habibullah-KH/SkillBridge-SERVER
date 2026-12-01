import cors from "cors";
import express from "express";
import type { Application } from "express";
import { toNodeHandler } from "better-auth/node";
import { auth as authFromLib } from "./lib/auth";

import { authRouter } from "./modules/auth/auth.routes";
import { CategoryRouter } from "./modules/category/category.routes";
import { tutorRouter } from "./modules/tutor/tutor.routes";
import errorHandler from "./globalErrorHandler";
import { notFound } from "./middleware/NotFound";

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

app.use("/api/categories", CategoryRouter)

app.use("/api/tutors", tutorRouter)

app.use(notFound)

app.use(errorHandler);
export default app;
