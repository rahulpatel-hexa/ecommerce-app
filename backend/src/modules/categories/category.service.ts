import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getSkipTake } from '../../utils/pagination';
import { slugify } from '../../utils/slugify';
import {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput,
} from './category.validation';

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageUrl: true,
  parentId: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

const findActiveOrThrow = async (id: number) => {
  const category = await prisma.category.findFirst({
    where: { id, deletedAt: null },
  });
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  return category;
};

const assertValidParent = async (parentId: number) => {
  const parent = await prisma.category.findFirst({
    where: { id: parentId, deletedAt: null },
  });

  if (!parent) {
    throw ApiError.notFound('Parent category not found');
  }

  if (parent.parentId !== null) {
    throw ApiError.badRequest('Only two levels of categories are supported');
  }
};

const publicChildrenQuery = {
  where: { isActive: true, deletedAt: null },
  orderBy: { name: 'asc' },
  select: categorySelect,
} as const;

const countChildren = async (id: number) =>
  prisma.category.count({ where: { parentId: id, deletedAt: null } });

const buildListWhere = (search?: string): Prisma.CategoryWhereInput => {
  const where: Prisma.CategoryWhereInput = {
    parentId: null,
    isActive: true,
    deletedAt: null,
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      {
        children: {
          some: {
            isActive: true,
            deletedAt: null,
            name: { contains: search, mode: 'insensitive' },
          },
        },
      },
    ];
  }

  return where;
};

export const categoryService = {
  async create(input: CreateCategoryInput) {
    const slug = slugify(input.name);

    if (!slug) {
      throw ApiError.badRequest('Category name must contain letters or numbers');
    }

    const existing = await prisma.category.findUnique({
      where: { slug },
    });

    if (existing) {
      throw ApiError.conflict('A category with this name already exists');
    }

    if (input.parentId !== undefined) {
      await assertValidParent(input.parentId);
    }

    return prisma.category.create({
      data: { ...input, slug },
      select: categorySelect,
    });
  },

  async list(query: ListCategoriesQuery) {
    const where = buildListWhere(query.search);

    const [categories, totalItems] = await prisma.$transaction([
      prisma.category.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...getSkipTake(query),
        select: {
          ...categorySelect,
          children: publicChildrenQuery,
        },
      }),

      prisma.category.count({ where }),
    ]);

    return {
      categories,
      meta: buildPaginationMeta(totalItems, query),
    };
  },

  async getBySlug(slug: string) {
    const category = await prisma.category.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      select: {
        ...categorySelect,
        children: publicChildrenQuery,
      },
    });

    if (!category) {
      throw ApiError.notFound('Category not found');
    }
    return category;
  },

  async update(id: number, input: UpdateCategoryInput) {
    await findActiveOrThrow(id);

    if (input.parentId !== undefined && input.parentId !== null) {
      if (input.parentId === id) {
        throw ApiError.badRequest('A category cannot be its own parent');
      }
      await assertValidParent(input.parentId);

      if ((await countChildren(id)) > 0) {
        throw ApiError.badRequest(
          'This category has subcategories, so it cannot become a subcategory',
        );
      }
    }

    return prisma.category.update({
      where: { id },
      data: input,
      select: categorySelect,
    });
  },

  async remove(id: number) {
    const category = await findActiveOrThrow(id);

    const children = await prisma.category.findMany({
      where: { parentId: id, deletedAt: null },
      select: { id: true, slug: true },
    });

    const deletedAt = new Date();

    await prisma.$transaction([
      ...children.map((child) =>
        prisma.category.update({
          where: { id: child.id },
          data: {
            deletedAt,
            isActive: false,
            slug: `${child.slug}-deleted-${child.id}`,
          },
        }),
      ),

      prisma.category.update({
        where: { id },
        data: {
          deletedAt,
          isActive: false,
          slug: `${category.slug}-deleted-${category.id}`,
        },
      }),
    ]);
  },
};
