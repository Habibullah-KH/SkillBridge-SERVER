import { prisma } from "../../lib/prisma.js";

export interface CreateReviewInput {
  bookingId: string;
  rating: number;
  comment: string;
}

const createReview = async (studentId: string, payload: CreateReviewInput) => {
  if (!Number.isInteger(payload.rating) || payload.rating < 1 || payload.rating > 5) {
    throw new Error("INVALID_RATING");
  }

  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: payload.bookingId },
      include: { review: true },
    });

    if (!booking) {
      throw new Error("BOOKING_NOT_FOUND");
    }

    if (booking.studentId !== studentId) {
      throw new Error("NOT_BOOKING_OWNER");
    }

    if (booking.status !== "COMPLETED") {
      throw new Error("BOOKING_NOT_COMPLETED");
    }

    if (booking.review) {
      throw new Error("REVIEW_ALREADY_EXISTS");
    }

    const review = await tx.review.create({
      data: {
        bookingId: booking.id,
        studentId,
        tutorId: booking.tutorId,
        rating: payload.rating,
        comment: payload.comment.trim(),
      },
    });

    const stats = await tx.review.aggregate({
      where: { tutorId: booking.tutorId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    const averageRating = Number((stats._avg.rating ?? 0).toFixed(2));
    const totalReviews = stats._count.rating;

    await tx.tutorProfile.update({
      where: { id: booking.tutorId },
      data: {
        averageRating,
        totalReviews,
      },
    });

    return {
      review,
      tutorStats: { averageRating, totalReviews },
    };
  });
};

const getTutorReviews = async (
  tutorId: string,
  pageInput?: unknown,
  limitInput?: unknown,
) => {
  const page = Math.max(1, Number(pageInput) || 1);
  const limit = Math.min(50, Math.max(1, Number(limitInput) || 10));
  const skip = (page - 1) * limit;

  const [reviews, total] = await prisma.$transaction([
    prisma.review.findMany({
      where: { tutorId },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        student: {
          select: { id: true, name: true, image: true },
        },
      },
    }),
    prisma.review.count({ where: { tutorId } }),
  ]);

  return {
    reviews,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const ReviewService = {
  createReview,
  getTutorReviews,
};