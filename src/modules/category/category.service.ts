import { prisma } from "../../lib/prisma";

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description: string;
  icon: string;
}

const getAllCategory = async () =>{
    const result = await prisma.category.findMany({
        orderBy: {name: "asc"},
        include: {
            _count: {
                select: {tutors: true}
            }
        }
    })
    return result;
}

const getCategoryById = async(id: string) => {
    return await prisma.category.findUnique({
        where: {id},
        include: {
            _count: {
                select: {tutors: true}
            }
        }
    })
}

const createCategory = async (payload: CreateCategoryInput) => {
  const result = await prisma.category.create({
    data: {
      name: payload.name.trim(),
      slug: payload.slug.trim().toLowerCase(),
      description: payload.description,
      icon: payload.icon,
    },
});
return result;
};


const deleteCategory = async(id: string) => {
    return await prisma.category.delete({
        where: {id}
    })
}


export const CategoryService = {
    getAllCategory,
    getCategoryById,
    createCategory,
    deleteCategory
}