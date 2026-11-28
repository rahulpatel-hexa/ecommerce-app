import { prisma } from '../../config/prisma';
import { MAX_CART_ITEMS, MAX_QUANTITY_PER_ITEM } from '../../constants/cart';
import { ApiError } from '../../utils/ApiError';
import { AddCartItemInput } from './cart.validation';

const cartItemSelect = {
  id: true,
  quantity: true,
  product: {
    select: { id: true, name: true, slug: true, price: true, stock: true },
  },
} as const;

export const cartService = {
  async addItem(userId: number, input: AddCartItemInput) {
    const product = await prisma.product.findFirst({
      where: {
        id: input.productId,
        isActive: true,
        deletedAt: null,
        category: { isActive: true, deletedAt: null },
      },
      select: { id: true, stock: true },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    if (product.stock < 1) {
      throw ApiError.conflict('Product is out of stock');
    }

    return prisma.$transaction(async (tx) => {
      const cart = await tx.cart.upsert({
        where: { userId },
        update: {},
        create: { userId },
        select: { id: true },
      });

      const itemKey = { cartId_productId: { cartId: cart.id, productId: product.id } };

      const existingItem = await tx.cartItem.findUnique({
        where: itemKey,
        select: { quantity: true },
      });

      if (!existingItem) {
        const itemCount = await tx.cartItem.count({ where: { cartId: cart.id } });
        if (itemCount >= MAX_CART_ITEMS) {
          throw ApiError.badRequest(`Cart can have at most ${MAX_CART_ITEMS} different items`);
        }
      }

      const newQuantity = (existingItem?.quantity ?? 0) + input.quantity;

      if (newQuantity > MAX_QUANTITY_PER_ITEM) {
        throw ApiError.badRequest(
          `You can add at most ${MAX_QUANTITY_PER_ITEM} units of a product`,
        );
      }

      if (newQuantity > product.stock) {
        throw ApiError.conflict(`Only ${product.stock} unit(s) available in stock`);
      }

      return tx.cartItem.upsert({
        where: itemKey,
        update: { quantity: newQuantity },
        create: { cartId: cart.id, productId: product.id, quantity: newQuantity },
        select: cartItemSelect,
      });
    });
  },
};
