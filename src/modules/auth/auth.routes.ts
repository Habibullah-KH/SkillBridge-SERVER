import { Router } from "express";
import auth from "../../middleware/auth.js";
import { getMeController } from "./auth.controller.js";

const router = Router();

router.get("/me", auth(), getMeController);

export const authRouter:Router = router;