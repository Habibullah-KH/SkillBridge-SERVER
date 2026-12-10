import { prisma } from "../../lib/prisma.js";

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description: string;
  icon: string;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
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


const deleteCategory = async(id: string) => {
    return await prisma.category.delete({
        where: {id}
    })
}

const updateCategory = async(id: string, payload: UpdateCategoryInput) => {
    const categoryData = await prisma.category.findUnique({
        where: {id}
    })

    if(!categoryData){
        throw new Error("Data not found")
    }

    return await prisma.category.update({
        where: {id}
    ,
    data: {
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.slug !== undefined
        ? { slug: payload.slug.trim().toLowerCase() }
        : {}),
      ...(payload.description !== undefined
        ? { description: payload.description }
        : {}),
      ...(payload.icon !== undefined ? { icon: payload.icon } : {}),
    },}
)
}


export const CategoryService = {
    getAllCategory,
    getCategoryById,
    createCategory,
    deleteCategory,
    updateCategory
}