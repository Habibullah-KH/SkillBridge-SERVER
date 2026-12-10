import type { NextFunction, Request, Response } from "express";
import { ReviewService } from "./review.service.js";

const createReview = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { bookingId, rating, comment } = req.body;

    if (!bookingId || rating === undefined || !comment || String(comment).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "bookingId, rating (1-5), and comment are required",
      });
    }

    const result = await ReviewService.createReview(req.user!.id, {
      bookingId,
      rating: Number(rating),
      comment: String(comment),
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      data: result,
    });
  } catch (error: any) {
    if (error instanceof Error && error.message === "INVALID_RATING") {
      return res.status(400).json({
        success: false,
        message: "Rating must be an integer between 1 and 5",
      });
    }
    if (error instanceof Error && error.message === "BOOKING_NOT_FOUND") {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }
    if (error instanceof Error && error.message === "NOT_BOOKING_OWNER") {
      return res.status(403).json({
        success: false,
        message: "You can only review your own bookings",
      });
    }
    if (error instanceof Error && error.message === "BOOKING_NOT_COMPLETED") {
      return res.status(400).json({
        success: false,
        message: "You can only review a COMPLETED booking",
      });
    }
    if (error instanceof Error && error.message === "REVIEW_ALREADY_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "A review has already been submitted for this booking",
      });
    }
    next(error);
  }
};

const getTutorReviews = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await ReviewService.getTutorReviews(
      req.params.id as string,
      req.query.page,
      req.query.limit,
    );

    return res.status(200).json({
      success: true,
      message: "Tutor reviews retrieved successfully",
      data: result.reviews,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

export const ReviewController = {
  createReview,
  getTutorReviews,
};