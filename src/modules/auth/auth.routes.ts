import { Router } from "express";
import auth from "../../middleware/auth";
import { getMeController } from "./auth.controller";

const router = Router();

router.get("/me", auth(), getMeController);

export const authRouter:Router = router;