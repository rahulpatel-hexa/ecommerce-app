import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { slugify } from '../../utils/slugify';
import { CreateProductInput } from './product.validation';

const productSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  compareAtPrice: true,
  stock: true,
  sku: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: { id: true, name: true, slug: true },
  },
} as const;

export const productService = {
  async create(input: CreateProductInput) {
    const slug = slugify(input.name);
    if (!slug) {
      throw ApiError.badRequest('Product name must contain letters or numbers');
    }

    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, isActive: true, deletedAt: null },
    });
    if (!category) {
      throw ApiError.notFound('Category not found');
    }

    const slugTaken = await prisma.product.findUnique({
      where: { slug },
    });
    if (slugTaken) {
      throw ApiError.conflict('A product with this name already exists');
    }

    if (input.sku) {
      const skuTaken = await prisma.product.findUnique({ where: { sku: input.sku } });
      if (skuTaken) {
        throw ApiError.conflict('A product with this SKU already exists');
      }
    }

    return prisma.product.create({
      data: { ...input, slug },
      select: productSelect,
    });
  },
};
