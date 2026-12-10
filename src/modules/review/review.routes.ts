import { Router } from "express";
import auth, { UserRole } from "../../middleware/auth.js";
import { ReviewController } from "./review.controller.js";

// Mounted at /api/reviews
export const reviewRouter = Router();
reviewRouter.post("/", auth(UserRole.STUDENT), ReviewController.createReview);

// Mounted at /api/tutors/:id/reviews (or merged into tutorRouter)
export const tutorReviewsRouter = Router({ mergeParams: true });
tutorReviewsRouter.get("/", ReviewController.getTutorReviews);