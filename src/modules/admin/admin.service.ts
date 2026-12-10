import { prisma } from "../../lib/prisma.js";

const getPlatformStats = async () => {
  const [
    totalUsers,
    totalStudents,
    totalTutors,
    totalCategories,
    totalBookings,
    confirmedBookings,
    completedBookings,
    cancelledBookings,
    revenueAgg,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "TUTOR" } }),
    prisma.category.count(),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: "CONFIRMED" } }),
    prisma.booking.count({ where: { status: "COMPLETED" } }),
    prisma.booking.count({ where: { status: "CANCELLED" } }),
    prisma.booking.aggregate({
      where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
      _sum: { totalPrice: true },
    }),
  ]);

  return {
    users: {
      total: totalUsers,
      students: totalStudents,
      tutors: totalTutors,
    },
    categories: totalCategories,
    bookings: {
      total: totalBookings,
      confirmed: confirmedBookings,
      completed: completedBookings,
      cancelled: cancelledBookings,
    },
    grossBookingValue: Number((revenueAgg._sum.totalPrice ?? 0).toFixed(2)),
  };
};

const getAllUsers = async (query: {
  role?: string;
  status?: string;
  search?: string;
  page?: unknown;
  limit?: unknown;
}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.role && ["STUDENT", "TUTOR", "ADMIN"].includes(query.role)) {
    where.role = query.role;
  }
  if (query.status && ["ACTIVE", "BANNED"].includes(query.status)) {
    where.status = query.status;
  }
  if (typeof query.search === "string" && query.search.trim() !== "") {
    const term = query.search.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
    ];
  }

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        image: true,
        emailVerified: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const updateUserStatus = async (
  targetUserId: string,
  status: "ACTIVE" | "BANNED",
  adminUserId: string,
) => {
  if (targetUserId === adminUserId && status === "BANNED") {
    throw new Error("SELF_BAN_NOT_ALLOWED");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { status },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      updatedAt: true,
    },
  });
};

const getAllBookings = async (query: {
  status?: string;
  page?: unknown;
  limit?: unknown;
}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.status && ["CONFIRMED", "COMPLETED", "CANCELLED"].includes(query.status)) {
    where.status = query.status;
  }

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        student: { select: { id: true, name: true, email: true } },
        tutor: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            category: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    bookings,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const createCategory = async (payload: {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
}) => {
  return prisma.category.create({
    data: {
      name: payload.name.trim(),
      slug: payload.slug.trim().toLowerCase(),
      description: payload.description?.trim() || null,
      icon: payload.icon?.trim() || null,
    },
  });
};

const updateCategory = async (
  categoryId: string,
  payload: {
    name?: string;
    slug?: string;
    description?: string;
    icon?: string;
  },
) => {
  return prisma.category.update({
    where: { id: categoryId },
    data: {
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.slug !== undefined
        ? { slug: payload.slug.trim().toLowerCase() }
        : {}),
      ...(payload.description !== undefined
        ? { description: payload.description }
        : {}),
      ...(payload.icon !== undefined ? { icon: payload.icon } : {}),
    },
  });
};

const deleteCategory = async (categoryId: string) => {
  const linkedTutors = await prisma.tutorProfile.count({
    where: { categoryId },
  });

  if (linkedTutors > 0) {
    throw new Error("CATEGORY_IN_USE");
  }

  return prisma.category.delete({
    where: { id: categoryId },
  });
};

export const AdminService = {
  getPlatformStats,
  getAllUsers,
  updateUserStatus,
  getAllBookings,
  createCategory,
  updateCategory,
  deleteCategory,
};