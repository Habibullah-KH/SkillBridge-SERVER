import express, { Router } from "express";
import auth, { UserRole } from "../../middleware/auth.js";
import { TutorProfileController } from "./tutor.controller.js";

const router = express.Router();

router.get("/", TutorProfileController.getAllTutors);
router.get("/:userId", TutorProfileController.getTutorById);

router.put(
  "/profile",
  auth(UserRole.TUTOR),
  TutorProfileController.upsertTutorProfile,
);

router.put(
  "/availability",
  auth(UserRole.TUTOR),
  TutorProfileController.tutorAvailability,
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
