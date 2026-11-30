import { prisma } from '../../config/prisma';
import { MAX_CART_ITEMS, MAX_QUANTITY_PER_ITEM } from '../../constants/cart';
import { ApiError } from '../../utils/ApiError';
import { AddCartItemInput } from './cart.validation';
import { Prisma } from '../../generated/prisma/client';
import { formatMoney } from '../../utils/money';
import { imageOrderBy, imageSelect, toImageResponse } from '../products/product.images';
import { UpdateCartItemInput } from './cart.validation';

const cartItemSelect = {
  id: true,
  quantity: true,
  product: {
    select: { id: true, name: true, slug: true, price: true, stock: true },
  },
} as const;

const cartSelect = {
  id: true,
  items: {
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      quantity: true,
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          stock: true,
          isActive: true,
          deletedAt: true,
          category: { select: { isActive: true, deletedAt: true } },
          images: { orderBy: imageOrderBy, take: 1, select: imageSelect },
        },
      },
    },
  },
} satisfies Prisma.CartSelect;

type CartRow = Prisma.CartGetPayload<{ select: typeof cartSelect }>;
type CartItemRow = CartRow['items'][number];

interface CartItemIssue {
  code: 'UNAVAILABLE' | 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK';
  message: string;
  availableQuantity?: number;
}

interface VisibilityFields {
  isActive: boolean;
  deletedAt: Date | null;
  category: { isActive: boolean; deletedAt: Date | null };
}

const isProductVisible = (product: VisibilityFields): boolean =>
  product.isActive &&
  product.deletedAt === null &&
  product.category.isActive &&
  product.category.deletedAt === null;

const getItemIssue = ({ product, quantity }: CartItemRow): CartItemIssue | null => {
  if (!isProductVisible(product)) {
    return { code: 'UNAVAILABLE', message: 'This product is no longer available' };
  }

  if (product.stock < 1) {
    return { code: 'OUT_OF_STOCK', message: 'This product is out of stock' };
  }
  if (quantity > product.stock) {
    return {
      code: 'INSUFFICIENT_STOCK',
      message: `Only ${product.stock} unit(s) available`,
      availableQuantity: product.stock,
    };
  }
  return null;
};

const fetchCart = async (userId: number) => {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: cartSelect,
  });

  let subtotal = new Prisma.Decimal(0);
  let totalQuantity = 0;
  let hasIssues = false;

  const items = [];

  for (const item of cart?.items ?? []) {
    const issue = getItemIssue(item);
    const unitPrice = item.product.price;
    const lineTotal = unitPrice.mul(item.quantity);
    const [image] = item.product.images;

    totalQuantity += item.quantity;

    if (issue) {
      hasIssues = true;
    } else {
      subtotal = subtotal.add(lineTotal);
    }

    items.push({
      id: item.id,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        thumbnail: image ? toImageResponse(image) : null,
      },
      unitPrice: formatMoney(unitPrice),
      lineTotal: formatMoney(lineTotal),
      issue,
    });
  }

  return {
    items,
    summary: {
      totalItems: items.length,
      totalQuantity,
      subtotal: formatMoney(subtotal),
      hasIssues,
    },
  };
};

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

  getCart: fetchCart,

  async updateItemQuantity(userId: number, itemId: number, input: UpdateCartItemInput) {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId } },
      select: {
        id: true,
        quantity: true,
        product: {
          select: {
            stock: true,
            isActive: true,
            deletedAt: true,
            category: { select: { isActive: true, deletedAt: true } },
          },
        },
      },
    });

    if (!item) {
      throw ApiError.notFound('Cart item not found');
    }

    if (!isProductVisible(item.product)) {
      throw ApiError.conflict(
        'This product is no longer available. Please remove it from your cart',
      );
    }

    if (input.quantity > item.product.stock) {
      throw ApiError.conflict(
        item.product.stock < 1
          ? 'Product is out of stock'
          : `Only ${item.product.stock} unit(s) available in stock`,
      );
    }

    if (input.quantity !== item.quantity) {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: input.quantity },
      });
    }

    return fetchCart(userId);
  },

  async removeItem(userId: number, itemId: number) {
    const { count } = await prisma.cartItem.deleteMany({
      where: { id: itemId, cart: { userId } },
    });

    if (count === 0) {
      throw ApiError.notFound('Cart item not found');
    }

    return fetchCart(userId);
  },

  async clearCart(userId: number) {
    await prisma.cartItem.deleteMany({
      where: { cart: { userId } },
    });

    return fetchCart(userId);
  },
};
