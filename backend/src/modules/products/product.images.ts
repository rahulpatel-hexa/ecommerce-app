import { Prisma } from '../../generated/prisma/client';
import { getProductImageUrl } from '../../services/storage.service';

export const imageSelect = {
  id: true,
  key: true,
  altText: true,
  isPrimary: true,
  sortOrder: true,
} as const;

export type ImageRow = Prisma.ProductImageGetPayload<{ select: typeof imageSelect }>;

export const imageOrderBy = [
  { isPrimary: 'desc' },
  { sortOrder: 'asc' },
  { id: 'asc' },
] satisfies Prisma.ProductImageOrderByWithRelationInput[];

export const toImageResponse = (image: ImageRow) => ({
  id: image.id,
  url: getProductImageUrl(image.key),
  altText: image.altText,
  isPrimary: image.isPrimary,
  sortOrder: image.sortOrder,
});
