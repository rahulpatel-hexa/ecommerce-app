import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getSkipTake } from '../../utils/pagination';
import { slugify } from '../../utils/slugify';
import { CreateProductInput, ListProductsQuery, UpdateProductInput } from './product.validation';
import { detectImageType } from '../../utils/imageType';
import {
  deleteProductImage,
  getProductImageUrl,
  saveProductImage,
} from '../../services/storage.service';

const MAX_IMAGES_PER_PRODUCT = 8;

const imageSelect = {
  id: true,
  key: true,
  altText: true,
  isPrimary: true,
  sortOrder: true,
} as const;

type ImageRow = Prisma.ProductImageGetPayload<{ select: typeof imageSelect }>;

const imageOrderBy = [
  { isPrimary: 'desc' },
  { sortOrder: 'asc' },
  { id: 'asc' },
] satisfies Prisma.ProductImageOrderByWithRelationInput[];

const toImageResponse = (image: ImageRow) => ({
  id: image.id,
  url: getProductImageUrl(image.key),
  altText: image.altText,
  isPrimary: image.isPrimary,
  sortOrder: image.sortOrder,
});

// const toImageResponse = (image: {
//   id: number;
//   key: string;
//   altText: string | null;
//   isPrimary: boolean;
//   sortOrder: number;
// }) => ({
//   id: image.id,
//   url: getProductImageUrl(image.key),
//   altText: image.altText,
//   isPrimary: image.isPrimary,
//   sortOrder: image.sortOrder,
// });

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
  images: { orderBy: imageOrderBy, select: imageSelect },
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
  images: { orderBy: imageOrderBy, take: 1, select: imageSelect },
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

const withThumbnail = <T extends { images: ImageRow[] }>(product: T) => {
  const { images, ...rest } = product;
  const [primaryImage] = images;

  return {
    ...rest,
    thumbnail: primaryImage ? toImageResponse(primaryImage) : null,
  };
};

const withImageUrls = <T extends { images: ImageRow[] }>(product: T) => {
  const { images, ...rest } = product;

  return {
    ...rest,
    images: images.map(toImageResponse),
  };
};

const assertProductExists = async (productId: number) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: { id: true },
  });
  if (!product) {
    throw ApiError.notFound('Product not found');
  }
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
    return withImageUrls(product);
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

    return {
      products: products.map(withThumbnail),
      meta: buildPaginationMeta(totalItems, query),
    };
  },

  async update(id: number, input: UpdateProductInput) {
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    if (input.categoryId !== undefined && input.categoryId !== product.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: input.categoryId, isActive: true, deletedAt: null },
      });
      if (!category) {
        throw ApiError.notFound('Category not found');
      }
    }

    if (input.sku) {
      const skuOwner = await prisma.product.findFirst({
        where: { sku: input.sku, id: { not: id } },
      });
      if (skuOwner) {
        throw ApiError.conflict('A product with this SKU already exists');
      }
    }

    const finalPrice = new Prisma.Decimal(input.price ?? product.price);
    const finalCompareAtPrice =
      input.compareAtPrice === undefined ? product.compareAtPrice : input.compareAtPrice;

    if (finalCompareAtPrice !== null && new Prisma.Decimal(finalCompareAtPrice).lte(finalPrice)) {
      throw ApiError.badRequest('Compare-at price must be greater than price');
    }

    return prisma.product.update({
      where: { id },
      data: input,
      select: productSelect,
    });
  },

  async remove(id: number) {
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    await prisma.product.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        slug: `${product.slug}-deleted-${product.id}`,
        sku: product.sku ? `${product.sku}-DELETED-${product.id}` : null,
      },
    });
  },

  async addImages(productId: number, files: Express.Multer.File[]) {
    if (files.length === 0) {
      throw ApiError.badRequest('At least one image is required');
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
      select: { id: true },
    });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const existingCount = await prisma.productImage.count({ where: { productId } });
    if (existingCount + files.length > MAX_IMAGES_PER_PRODUCT) {
      throw ApiError.badRequest(`A product can have at most ${MAX_IMAGES_PER_PRODUCT} images`);
    }

    const validFiles = files.map((file) => {
      const type = detectImageType(file.buffer);
      if (!type) {
        throw ApiError.badRequest(`"${file.originalname}" is not a valid JPEG, PNG or WebP image`);
      }
      return { buffer: file.buffer, ext: type.ext };
    });

    const keys = await Promise.all(
      validFiles.map((file) => saveProductImage(file.buffer, file.ext)),
    );

    try {
      const images = await prisma.$transaction(async (tx) => {
        const primaryExists =
          (await tx.productImage.count({ where: { productId, isPrimary: true } })) > 0;
        const lastImage = await tx.productImage.aggregate({
          where: { productId },
          _max: { sortOrder: true },
        });
        const startOrder = (lastImage._max.sortOrder ?? -1) + 1;

        const created = [];
        for (const [index, key] of keys.entries()) {
          created.push(
            await tx.productImage.create({
              data: {
                productId,
                key,
                isPrimary: !primaryExists && index === 0,
                sortOrder: startOrder + index,
              },
              select: imageSelect,
            }),
          );
        }
        return created;
      });

      return images.map(toImageResponse);
    } catch (error) {
      await Promise.allSettled(keys.map((key) => deleteProductImage(key)));
      throw error;
    }
  },

  async setPrimaryImage(productId: number, imageId: number) {
    await assertProductExists(productId);

    await prisma.$transaction(async (tx) => {
      const image = await tx.productImage.findFirst({
        where: { id: imageId, productId },
        select: { id: true },
      });
      if (!image) {
        throw ApiError.notFound('Image not found');
      }

      await tx.productImage.updateMany({
        where: { productId, isPrimary: true, id: { not: imageId } },
        data: { isPrimary: false },
      });

      await tx.productImage.update({
        where: { id: imageId },
        data: { isPrimary: true },
      });
    });

    const images = await prisma.productImage.findMany({
      where: { productId },
      orderBy: imageOrderBy,
      select: imageSelect,
    });

    return images.map(toImageResponse);
  },

  async removeImage(productId: number, imageId: number) {
    await assertProductExists(productId);

    const key = await prisma.$transaction(async (tx) => {
      const image = await tx.productImage.findFirst({
        where: { id: imageId, productId },
      });
      if (!image) {
        throw ApiError.notFound('Image not found');
      }

      await tx.productImage.delete({
        where: { id: image.id },
      });

      if (image.isPrimary) {
        const nextImage = await tx.productImage.findFirst({
          where: { productId },
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          select: { id: true },
        });

        if (nextImage) {
          await tx.productImage.update({
            where: { id: nextImage.id },
            data: { isPrimary: true },
          });
        }
      }

      return image.key;
    });

    try {
      await deleteProductImage(key);
    } catch (error) {
      console.error(`Failed to delete image file ${key}`, error);
    }
  },
};
