import type { NextFunction, Request, Response } from "express";
import { TutorProfileService } from "./tutor.service.js";

const getAllTutors = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await TutorProfileService.getAllTutors(req.query);
    return res.status(200).json({
      success: true,
      message: "Tutors retrieved successfully",
      data: result.tutors,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

const getTutorById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const tutor = await TutorProfileService.getTutorById(req.params.userId as string);
    if (!tutor || tutor.user?.status === "BANNED") {
      return res.status(404).json({
        success: false,
        message: "Tutor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Tutor details retrieved successfully",
      data: tutor,
    });
  } catch (error) {
    next(error);
  }
};

const upsertTutorProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;
    const { categoryId, headline, bio, hourlyRate, experienceYears, subjects } =
      req.body;

    if (!categoryId || !headline || !bio || hourlyRate === undefined) {
      return res.status(400).json({
        success: false,
        message:
          "categoryId, headline, bio, and hourlyRate are required fields",
      });
    }

    const profile = await TutorProfileService.upsertTutorProfile(userId, {
      categoryId,
      headline,
      bio,
      hourlyRate,
      experienceYears,
      subjects,
    });

    return res.status(200).json({
      success: true,
      message: "Tutor profile saved successfully",
      data: profile,
    });
  } catch (error: any) {
    if (error?.code === "P2003") {
      return res.status(400).json({
        success: false,
        message: "Invalid categoryId — selected category does not exist",
      });
    }
    next(error);
  }
};

const toggleFeaturedTutor = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { isFeatured } = req.body;
    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "'isFeatured' must be a boolean",
      });
    }

    const updated = await TutorProfileService.toggleFeaturedTutor(
      req.params.id as string,
      isFeatured,
    );
    return res.status(200).json({
      success: true,
      message: "Tutor featured status updated",
      data: updated,
    });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Tutor profile not found",
      });
    }
    next(error);
  }
};

const deleteTutorProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await TutorProfileService.deleteTutorProfile(req.params.id as string);
    return res.status(200).json({
      success: true,
      message: "Tutor profile deleted successfully",
    });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Tutor profile not found",
      });
    }
    next(error);
  }};

const tutorAvailability = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;
    const rawSlots = Array.isArray(req.body)
      ? req.body
      : req.body?.availability;

    if (!Array.isArray(rawSlots)) {
      return res.status(400).json({
        success: false,
        message: "'availability' must be an array of time slots",
      });
    }

    const updatedProfile = await TutorProfileService.tutorAvailability(
      userId,
      rawSlots,
    );

    return res.status(200).json({
      success: true,
      message: "Tutor availability updated successfully",
      data: updatedProfile,
    });
  } catch (error: any) {
    if (error instanceof Error) {
      if (
        [
          "INVALID_AVAILABILITY_FORMAT",
          "INVALID_AVAILABILITY_SLOT",
          "INVALID_DAY",
          "INVALID_TIME_RANGE",
        ].includes(error.message)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid availability slot: ${error.message}`,
        });
      }

      if (error.message === "TUTOR_PROFILE_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Create a tutor profile first before setting availability",
        });
      }
    }

    next(error);
  }
};
export const TutorProfileController = {
  getAllTutors,
  getTutorById,
  upsertTutorProfile,
  toggleFeaturedTutor,
  deleteTutorProfile,
  tutorAvailability
};