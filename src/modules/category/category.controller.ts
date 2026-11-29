import type { Request, Response } from "express";
import { CategoryService } from "./category.service";

const getAllCategory = async (req: Request, res: Response) => {
  try {
    const result = await CategoryService.getAllCategory();
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error creating category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get category",
    });
  }
};

const getCategoryById = async (req: Request, res: Response) => {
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
    console.error("Error creating category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get category",
    });
  }
};

const createCategory = async (req: Request, res: Response) => {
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

const deleteCategory = async (req: Request, res: Response) => {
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
        data: result
    })
  } catch (error) {
    console.log("Error to delete category :", error);
    return res.status(500).json({
      success: false,
      message: "Faild to delete category",
    });
  }
};

const updateCategory = async(req: Request, res: Response) => {
    try {
    const updated = await CategoryService.updateCategory(req.params.id as string, req.body);
    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: updated,
    });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }
    if (error?.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Another category already uses that name or slug",
      });
    }
    console.error("Error updating category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update category",
    });
  }
}

export const CategoryControler = {
  createCategory,
  getAllCategory,
  getCategoryById,
  deleteCategory,
  updateCategory
};
