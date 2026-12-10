import type { NextFunction, Request, Response } from "express";
import { BookingService } from "./booking.service.js";

const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const studentId = req.user!.id;
    const { tutorId, subject, sessionDate, startTime, endTime, notes } = req.body;

    if (!tutorId || !subject || !sessionDate || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: "tutorId, subject, sessionDate, startTime, and endTime are required",
      });
    }

    const booking = await BookingService.createBooking(studentId, {
      tutorId,
      subject,
      sessionDate,
      startTime,
      endTime,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Session booked and confirmed",
      data: booking,
    });
  } catch (error: any) {
    if (
      error instanceof Error &&
      [
        "INVALID_TIME_FORMAT",
        "INVALID_DATE",
        "INVALID_TIME_RANGE",
        "OUTSIDE_AVAILABILITY",
      ].includes(error.message)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid booking request: ${error.message}`,
      });
    }
    if (error instanceof Error && error.message === "SELF_BOOKING_NOT_ALLOWED") {
      return res.status(400).json({
        success: false,
        message: "You cannot book your own tutor profile",
      });
    }
    if (error instanceof Error && error.message === "TUTOR_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Tutor profile not found or unavailable",
      });
    }
    if (error instanceof Error && error.message === "BOOKING_CONFLICT") {
      return res.status(409).json({
        success: false,
        message: "Requested time slot overlaps with an existing CONFIRMED booking",
      });
    }
    next(error);
  }
};

const getUserBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookings = await BookingService.getUserBookings(
      req.user!.id,
      req.user!.role as string,
      {
        status: req.query.status as string | undefined,
        timeframe: req.query.timeframe as string | undefined,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

const getBookingById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const booking = await BookingService.getBookingById(
      req.params.id as string,
      req.user!.id,
      req.user!.role as string,
    );

    return res.status(200).json({
      success: true,
      message: "Booking details retrieved successfully",
      data: booking,
    });
  } catch (error: any) {
    if (error instanceof Error && error.message === "BOOKING_NOT_FOUND") {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }
    if (error instanceof Error && error.message === "FORBIDDEN_BOOKING_ACCESS") {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    next(error);
  }
};

const updateBookingStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { status } = req.body;
    if (status !== "COMPLETED" && status !== "CANCELLED") {
      return res.status(400).json({
        success: false,
        message: "Status must be either COMPLETED or CANCELLED",
      });
    }

    const updated = await BookingService.updateBookingStatus(
      req.params.id as string,
      status,
      req.user!.id,
      req.user!.role as string,
    );

    return res.status(200).json({
      success: true,
      message: `Booking marked as ${status}`,
      data: updated,
    });
  } catch (error: any) {
    if (error instanceof Error && error.message === "BOOKING_NOT_FOUND") {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }
    if (error instanceof Error && error.message === "TERMINAL_BOOKING_STATE") {
      return res.status(400).json({
        success: false,
        message: "Completed or cancelled bookings cannot be modified",
      });
    }
    if (
      error instanceof Error &&
      ["ONLY_TUTOR_CAN_COMPLETE", "ONLY_STUDENT_CAN_CANCEL"].includes(error.message)
    ) {
      return res.status(403).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const BookingController = {
  createBooking,
  getUserBookings,
  getBookingById,
  updateBookingStatus,
};