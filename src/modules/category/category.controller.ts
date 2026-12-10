import type { NextFunction, Request, Response } from "express";
import { CategoryService } from "./category.service.js";

const getAllCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await CategoryService.getAllCategory();
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    next(error);
  }
};

const getCategoryById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const category = await CategoryService.getCategoryById(
      req.params.id as string,
    );
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Category retrieved successfully",
      data: category,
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
    if (!req.user) {
      return res.status(403).json({
        success: false,
        error: "unauthorized",
      });
    }
    const { name, slug, description, icon } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Both 'name' and 'slug' are required",
      });
    }
    const result = await CategoryService.createCategory({
      name,
      slug,
      description,
      icon,
    });
    res.status(201).json({
      success: true,
      message: "Data insert successfully !!",
      data: result,
    });
  } catch (error: any) {
    next(error);
  }
};

const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) {
      return res.status(403).json({
        success: false,
        error: "unauthorized",
      });
    }

    const result = await CategoryService.deleteCategory(req.params.id as string);
    return res.status(200).json({
      success: true,
      message: "category deleted successfuly",
      data: result,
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
    const updated = await CategoryService.updateCategory(
      req.params.id as string,
      req.body,
    );
    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: updated,
    });
  } catch (error: any) {
    next(error);
  }
};

export const CategoryControler = {
  createCategory,
  getAllCategory,
  getCategoryById,
  deleteCategory,
  updateCategory,
};