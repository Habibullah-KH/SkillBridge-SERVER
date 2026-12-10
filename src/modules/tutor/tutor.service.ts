import { prisma } from "../../lib/prisma.js";

export interface UpsertTutorProfileInput {
  categoryId: string;
  headline: string;
  bio: string;
  hourlyRate: number;
  experienceYears?: number;
  subjects: string[];
}

export interface GetAllTutorsQuery {
  search?: string;
  category?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  minRating?: string | number;
  featured?: string | boolean;
  sortBy?: string;
  page?: string | number;
  limit?: string | number;
}

const getAllTutors = async (query: GetAllTutorsQuery = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const where: any = {
    user: {
      status: "ACTIVE",
    },
  };

  if (query.featured === true || query.featured === "true") {
    where.isFeatured = true;
  }

  if (typeof query.category === "string" && query.category.trim() !== "") {
    const categoryFilter = query.category.trim();
    where.OR = [
      { categoryId: categoryFilter },
      { category: { slug: categoryFilter } },
    ];
  }

  const minPrice =
    query.minPrice !== undefined && query.minPrice !== ""
      ? Number(query.minPrice)
      : NaN;
  const maxPrice =
    query.maxPrice !== undefined && query.maxPrice !== ""
      ? Number(query.maxPrice)
      : NaN;

  if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
    where.hourlyRate = {
      ...(!Number.isNaN(minPrice) ? { gte: minPrice } : {}),
      ...(!Number.isNaN(maxPrice) ? { lte: maxPrice } : {}),
    };
  }

  const minRating =
    query.minRating !== undefined && query.minRating !== ""
      ? Number(query.minRating)
      : NaN;

  if (!Number.isNaN(minRating)) {
    where.averageRating = { gte: minRating };
  }

  if (typeof query.search === "string" && query.search.trim() !== "") {
    const searchTerm = query.search.trim();
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { headline: { contains: searchTerm, mode: "insensitive" } },
          { bio: { contains: searchTerm, mode: "insensitive" } },
          { subjects: { has: searchTerm } },
          { user: { name: { contains: searchTerm, mode: "insensitive" } } },
        ],
      },
    ];
  }

  let orderBy: any = { averageRating: "desc" };
  switch (query.sortBy) {
    case "price_asc":
      orderBy = { hourlyRate: "asc" };
      break;
    case "price_desc":
      orderBy = { hourlyRate: "desc" };
      break;
    case "rating_desc":
      orderBy = { averageRating: "desc" };
      break;
    case "newest":
      orderBy = { createdAt: "desc" };
      break;
  }

  const [tutors, total] = await prisma.$transaction([
    prisma.tutorProfile.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        category: true,
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            role: true,
            status: true,
          },
        },
      },
    }),
    prisma.tutorProfile.count({ where }),
  ]);

  return {
    tutors,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const upsertTutorProfile = async (
  userId: string,
  payload: UpsertTutorProfileInput
) => {
  return prisma.tutorProfile.upsert({
    where: { userId },
    create: {
      userId,
      categoryId: payload.categoryId,
      headline: payload.headline,
      bio: payload.bio,
      hourlyRate: Number(payload.hourlyRate),
      experienceYears: Number(payload.experienceYears ?? 0),
      subjects: payload.subjects ?? [],
    },
    update: {
      categoryId: payload.categoryId,
      headline: payload.headline,
      bio: payload.bio,
      hourlyRate: Number(payload.hourlyRate),
      experienceYears: Number(payload.experienceYears ?? 0),
      subjects: payload.subjects ?? [],
    },
    include: {
      category: true,
      user: {
        select: { id: true, name: true, email: true, image: true, role: true },
      },
    },
  });
};

const getTutorById = async (id: string) => {
  return prisma.tutorProfile.findUnique({
    where: { id },
    include: {
      category: true,
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          role: true,
          status: true,
        },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          student: {
            select: { id: true, name: true, image: true },
          },
        },
      },
    },
  });
};

const toggleFeaturedTutor = async (
  tutorProfileId: string,
  isFeatured: boolean
) => {
  return prisma.tutorProfile.update({
    where: { id: tutorProfileId },
    data: { isFeatured },
  });
};

const deleteTutorProfile = async (tutorProfileId: string) => {
  return prisma.tutorProfile.delete({
    where: { id: tutorProfileId },
  });
};

export const TutorProfileService = {
upsertTutorProfile,
toggleFeaturedTutor,
deleteTutorProfile,
getTutorById,
getAllTutors
}