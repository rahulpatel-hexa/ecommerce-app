import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getSkipTake } from '../../utils/pagination';
import { slugify } from '../../utils/slugify';
import { CreateProductInput, ListProductsQuery } from './product.validation';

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

const publicProductSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  compareAtPrice: true,
  stock: true,
  createdAt: true,
  category: {
    select: { id: true, name: true, slug: true },
  },
} as const;

const listProductSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  compareAtPrice: true,
  stock: true,
  createdAt: true,
  category: {
    select: { id: true, name: true, slug: true },
  },
} as const;

const buildListWhere = (query: ListProductsQuery): Prisma.ProductWhereInput => {
  const conditions: Prisma.ProductWhereInput[] = [
    {
      isActive: true,
      deletedAt: null,
      category: { isActive: true, deletedAt: null },
    },
  ];

  if (query.categorySlug) {
    conditions.push({
      category: {
        OR: [{ slug: query.categorySlug }, { parent: { slug: query.categorySlug } }],
      },
    });
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    conditions.push({ price: { gte: query.minPrice, lte: query.maxPrice } });
  }

  if (query.inStock) {
    conditions.push({ stock: { gt: 0 } });
  }

  if (query.search) {
    const words = query.search.split(/\s+/).slice(0, 5);

    for (const word of words) {
      conditions.push({
        OR: [
          { name: { contains: word, mode: 'insensitive' } },
          { description: { contains: word, mode: 'insensitive' } },
        ],
      });
    }
  }

  return { AND: conditions };
};

const sortOrderBy: Record<ListProductsQuery['sort'], Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  price_asc: [{ price: 'asc' }, { id: 'asc' }],
  price_desc: [{ price: 'desc' }, { id: 'desc' }],
  name_asc: [{ name: 'asc' }, { id: 'asc' }],
};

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

  async getBySlug(slug: string) {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        isActive: true,
        deletedAt: null,
        category: {
          isActive: true,
          deletedAt: null,
        },
      },
      select: publicProductSelect,
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }
    return product;
  },

  async list(query: ListProductsQuery) {
    const where = buildListWhere(query);

    const [products, totalItems] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        orderBy: sortOrderBy[query.sort],
        ...getSkipTake(query),
        select: listProductSelect,
      }),
      prisma.product.count({ where }),
    ]);

    return { products, meta: buildPaginationMeta(totalItems, query) };
  },
};
