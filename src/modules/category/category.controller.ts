import type { Request, Response } from "express";
import { CategoryService } from "./category.service";

const createCategory = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(403).json({
        success: false,
        error: "unauthorized"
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
    if (error?.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "A category with this name or slug already exists",
      });
    }
    console.error("Error creating category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create category",
    });
  }
};

export const CategoryControler = {
    createCategory
}
