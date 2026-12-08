import type {} from "express";

export interface ExpressAuthUser {
  id: string;
  name?: string | null;
  email?: string | null;
  emailVerified?: boolean;
  image?: string | null;
  role?: string | null;
  status?: string | null;
  phone?: string | null;
}

export interface ExpressAuthSession {
  id?: string;
  userId?: string;
  expiresAt?: Date | string;
}

declare global {
  namespace Express {
    interface Request {
      user?: ExpressAuthUser;
      session?: ExpressAuthSession;
    }
  }
}