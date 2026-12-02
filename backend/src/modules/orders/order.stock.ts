import { Prisma } from '../../generated/prisma/client';

export const restoreStock = async (
  tx: Prisma.TransactionClient,
  items: { productId: number; quantity: number }[],
) => {
  const sortedItems = [...items].sort((a, b) => a.productId - b.productId);

  for (const { productId, quantity } of sortedItems) {
    await tx.product.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });
  }
};
