import express, { Router } from "express";
import auth, { UserRole } from "../../middleware/auth";
import { TutorProfileController } from "./tutor.controller";

const router = express.Router();

router.get("/", TutorProfileController.getAllTutors);
router.get("/:id", TutorProfileController.getTutorById);

router.put(
  "/profile",
  auth(UserRole.TUTOR),
  TutorProfileController.upsertTutorProfile,
);

router.patch(
  "/:id/featured",
  auth(UserRole.ADMIN),
  TutorProfileController.toggleFeaturedTutor,
);
router.delete(
  "/:id",
  auth(UserRole.ADMIN),
  TutorProfileController.deleteTutorProfile,
);

export const tutorRouter = router;
