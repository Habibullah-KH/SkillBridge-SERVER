import { Router } from "express";
import auth, { UserRole } from "../../middleware/auth.js";
import { BookingController } from "./booking.controller.js";

const router = Router();

router.post("/", auth(UserRole.STUDENT), BookingController.createBooking);
router.get(
  "/",
  auth(UserRole.STUDENT, UserRole.TUTOR),
  BookingController.getUserBookings,
);
router.get(
  "/:id",
  auth(UserRole.STUDENT, UserRole.TUTOR, UserRole.ADMIN),
  BookingController.getBookingById,
);
router.patch(
  "/:id/status",
  auth(UserRole.STUDENT, UserRole.TUTOR, UserRole.ADMIN),
  BookingController.updateBookingStatus,
);

export const bookingRouter = router;