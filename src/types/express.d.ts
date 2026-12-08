import type {} from "express";
import type { auth } from "../lib/auth";

type InferredSession = typeof auth.$Infer.Session;

type SessionUser = InferredSession extends { user: infer U }
  ? Omit<U, "role" | "status" | "phone"> & {
      role?: string | null;
      status?: string | null;
      phone?: string | null;
    }
  : {
      id: string;
      name?: string | null;
      email?: string | null;
      role?: string | null;
      status?: string | null;
      phone?: string | null;
    };

type SessionRecord = InferredSession extends { session: infer S }
  ? S
  : Record<string, unknown>;

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
      session?: SessionRecord;
    }
  }
}