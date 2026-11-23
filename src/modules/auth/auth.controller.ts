import type { Request, Response } from "express";
import { getCurrentUserService } from "./auth.service";

export const getMeController = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const user = await getCurrentUserService(userId);

    return res.status(200).json({
      success: true,
      message: "Current user retrieved successfully",
      data: user,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "USER_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    console.error("Error in getMeController:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch current user",
    });
  }
};