export interface VisibilityFields {
  isActive: boolean;
  deletedAt: Date | null;
  category: { isActive: boolean; deletedAt: Date | null };
}

export const isProductVisible = (product: VisibilityFields): boolean =>
  product.isActive &&
  product.deletedAt === null &&
  product.category.isActive &&
  product.category.deletedAt === null;
