import { prisma } from "../../lib/prisma";

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description: string;
  icon: string;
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
console.log(result);
return result;
};


export const CategoryService = {
    createCategory
}