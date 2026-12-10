import { prisma } from "../../lib/prisma.js";
import { UserRole } from "../../middleware/auth.js";

export interface CreateBookingInput {
  tutorId: string; 
  subject: string;
  sessionDate: string; 
  startTime: string; 
  endTime: string; 
  notes?: string;
}

export interface GetBookingsFilter {
  status?: string;
  timeframe?: "upcoming" | "past" | string;
}

type AvailabilitySlot = {
  day: string;
  startTime: string;
  endTime: string;
};

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function parseTimeToMinutes(timeStr: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr.trim());
  if (!match) {
    throw new Error("INVALID_TIME_FORMAT");
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

function getDayNameFromDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("INVALID_DATE");
  }
  return DAYS_OF_WEEK[parsed.getUTCDay()]!;
}

function isWithinAvailability(
  availability: unknown,
  dayName: string,
  reqStartMin: number,
  reqEndMin: number,
): boolean {
  if (!Array.isArray(availability) || availability.length === 0) {
    return false;
  }

  return availability.some((slot: unknown) => {
    if (!slot || typeof slot !== "object") return false;
    const s = slot as AvailabilitySlot;
    if (!s.day || !s.startTime || !s.endTime) return false;
    if (s.day.toLowerCase() !== dayName.toLowerCase()) return false;

    const slotStart = parseTimeToMinutes(s.startTime);
    const slotEnd = parseTimeToMinutes(s.endTime);
    return reqStartMin >= slotStart && reqEndMin <= slotEnd;
  });
}

const createBooking = async (studentId: string, payload: CreateBookingInput) => {
  const startMin = parseTimeToMinutes(payload.startTime);
  const endMin = parseTimeToMinutes(payload.endTime);

  if (endMin <= startMin) {
    throw new Error("INVALID_TIME_RANGE");
  }

  const dayName = getDayNameFromDate(payload.sessionDate);
  const sessionDateObj = new Date(`${payload.sessionDate}T00:00:00.000Z`);

  const tutorProfile = await prisma.tutorProfile.findUnique({
    where: { id: payload.tutorId },
    include: {
      user: {
        select: { id: true, status: true },
      },
    },
  });

  if (!tutorProfile || tutorProfile.user?.status === "BANNED") {
    throw new Error("TUTOR_NOT_FOUND");
  }

  // 1. Prevent self-booking
  if (tutorProfile.userId === studentId) {
    throw new Error("SELF_BOOKING_NOT_ALLOWED");
  }

  // 2. Check slot falls inside tutor's availability
  if (!isWithinAvailability(tutorProfile.availability, dayName, startMin, endMin)) {
    throw new Error("OUTSIDE_AVAILABILITY");
  }

  // 3. Check overlapping CONFIRMED bookings on the same tutor & date
  const existingConfirmed = await prisma.booking.findMany({
    where: {
      tutorId: tutorProfile.id,
      sessionDate: sessionDateObj,
      status: "CONFIRMED",
    },
    select: {
      startTime: true,
      endTime: true,
    },
  });

  const hasOverlap = existingConfirmed.some((b) => {
    const existingStart = parseTimeToMinutes(b.startTime);
    const existingEnd = parseTimeToMinutes(b.endTime);
    // Overlap condition: startA < endB && endA > startB
    return startMin < existingEnd && endMin > existingStart;
  });

  if (hasOverlap) {
    throw new Error("BOOKING_CONFLICT");
  }

  // 4. Calculate totalPrice server-side from hourlyRate * durationInHours
  const durationInHours = (endMin - startMin) / 60;
  const totalPrice = Number((tutorProfile.hourlyRate * durationInHours).toFixed(2));

  return prisma.booking.create({
    data: {
      studentId,
      tutorId: tutorProfile.id,
      subject: payload.subject.trim(),
      sessionDate: sessionDateObj,
      startTime: payload.startTime.trim(),
      endTime: payload.endTime.trim(),
      totalPrice,
      status: "CONFIRMED",
      notes: payload.notes?.trim() || null,
    },
    include: {
      tutor: {
        include: {
          user: { select: { id: true, name: true, image: true } },
          category: true,
        },
      },
      student: {
        select: { id: true, name: true, email: true, image: true },
      },
    },
  });
};

const getUserBookings = async (
  userId: string,
  role: string,
  filters: GetBookingsFilter,
) => {
  const where: any = {};

  if (role === UserRole.TUTOR) {
    const tutorProfile = await prisma.tutorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    where.tutorId = tutorProfile ? tutorProfile.id : "__none__";
  } else {
    where.studentId = userId;
  }

  if (filters.status && ["CONFIRMED", "COMPLETED", "CANCELLED"].includes(filters.status)) {
    where.status = filters.status;
  }

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  if (filters.timeframe === "upcoming") {
    where.sessionDate = { gte: todayUtc };
  } else if (filters.timeframe === "past") {
    where.sessionDate = { lt: todayUtc };
  }

  return prisma.booking.findMany({
    where,
    orderBy: [{ sessionDate: "asc" }, { startTime: "asc" }],
    include: {
      tutor: {
        include: {
          user: { select: { id: true, name: true, image: true } },
          category: true,
        },
      },
      student: {
        select: { id: true, name: true, image: true },
      },
      review: true,
    },
  });
};

const getBookingById = async (
  bookingId: string,
  requesterId: string,
  requesterRole: string,
) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      tutor: {
        include: {
          user: { select: { id: true, name: true, image: true, email: true } },
          category: true,
        },
      },
      student: {
        select: { id: true, name: true, image: true, email: true },
      },
      review: true,
    },
  });

  if (!booking) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  const isAdmin = requesterRole === UserRole.ADMIN;
  const isStudent = booking.studentId === requesterId;
  const isTutor = booking.tutor?.userId === requesterId;

  if (!isAdmin && !isStudent && !isTutor) {
    throw new Error("FORBIDDEN_BOOKING_ACCESS");
  }

  return booking;
};

const updateBookingStatus = async (
  bookingId: string,
  nextStatus: "COMPLETED" | "CANCELLED",
  requesterId: string,
  requesterRole: string,
) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      tutor: { select: { userId: true } },
    },
  });

  if (!booking) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  // Terminal states cannot be changed
  if (booking.status === "COMPLETED" || booking.status === "CANCELLED") {
    throw new Error("TERMINAL_BOOKING_STATE");
  }

  if (nextStatus === "COMPLETED") {
    const canComplete =
      requesterRole === UserRole.ADMIN ||
      (requesterRole === UserRole.TUTOR && booking.tutor?.userId === requesterId);
    if (!canComplete) {
      throw new Error("ONLY_TUTOR_CAN_COMPLETE");
    }
  } else if (nextStatus === "CANCELLED") {
    const canCancel =
      requesterRole === UserRole.ADMIN ||
      (requesterRole === UserRole.STUDENT && booking.studentId === requesterId);
    if (!canCancel) {
      throw new Error("ONLY_STUDENT_CAN_CANCEL");
    }
  }

  return prisma.booking.update({
    where: { id: bookingId },
    data: { status: nextStatus },
  });
};

export const BookingService = {
  createBooking,
  getUserBookings,
  getBookingById,
  updateBookingStatus,
};