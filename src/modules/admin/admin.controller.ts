import type { NextFunction, Request, Response } from "express";
import { AdminService } from "./admin.service.js";

const getStats = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await AdminService.getPlatformStats();
    return res.status(200).json({
      success: true,
      message: "Platform statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AdminService.getAllUsers(req.query);
    return res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      data: result.users,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

const updateUserStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { status } = req.body;
    if (status !== "ACTIVE" && status !== "BANNED") {
      return res.status(400).json({
        success: false,
        message: "Status must be ACTIVE or BANNED",
      });
    }

    const updated = await AdminService.updateUserStatus(
      req.params.id as string,
      status,
      req.user!.id,
    );

    return res.status(200).json({
      success: true,
      message: `User status updated to ${status}`,
      data: updated,
    });
  } catch (error: any) {
    if (error instanceof Error && error.message === "SELF_BAN_NOT_ALLOWED") {
      return res.status(400).json({
        success: false,
        message: "Admins cannot ban their own account",
      });
    }
    next(error);
  }
};

const getBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AdminService.getAllBookings(req.query);
    return res.status(200).json({
      success: true,
      message: "All bookings retrieved successfully",
      data: result.bookings,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, slug, description, icon } = req.body;
    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "name and slug are required",
      });
    }

    const category = await AdminService.createCategory({
      name,
      slug,
      description,
      icon,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const updated = await AdminService.updateCategory(
      req.params.id as string,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await AdminService.deleteCategory(req.params.id as string);
    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error: any) {
    if (error instanceof Error && error.message === "CATEGORY_IN_USE") {
      return res.status(400).json({
        success: false,
        message: "Cannot delete category while tutors are still assigned to it",
      });
    }
    next(error);
  }
};

export const AdminController = {
  getStats,
  getUsers,
  updateUserStatus,
  getBookings,
  createCategory,
  updateCategory,
  deleteCategory,
};