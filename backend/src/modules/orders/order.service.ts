import { prisma } from '../../config/prisma';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '../../constants/order';
import { OrderStatus, PaymentStatus, Prisma } from '../../generated/prisma/client';
import { ApiError } from '../../utils/ApiError';
import { generateOrderNumber } from '../../utils/orderNumber';
import { imageOrderBy } from '../products/product.images';
import { isProductVisible } from '../products/product.rules';
import {
  orderSelect,
  toOrderResponse,
  orderListSelect,
  toOrderListItem,
  orderDetailSelect,
  toOrderDetailResponse,
} from './order.mapper';
import { CreateOrderInput, ListOrdersQuery, CancelOrderInput } from './order.validation';
import { buildPaginationMeta, getSkipTake } from '../../utils/pagination';
import { CUSTOMER_CANCELLABLE_STATUSES } from '../../constants/order';

const cartForOrderSelect = {
  items: {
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
          images: { orderBy: imageOrderBy, take: 1, select: { key: true } },
        },
      },
    },
  },
} satisfies Prisma.CartSelect;

const fetchOrderDetail = async (userId: number, orderId: number) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: orderDetailSelect,
  });

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  return toOrderDetailResponse(order);
};

const restoreStock = async (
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

export const orderService = {
  async create(userId: number, input: CreateOrderInput) {
    const address = await prisma.address.findFirst({
      where: { id: input.addressId, userId },
    });
    if (!address) {
      throw ApiError.notFound('Address not found');
    }

    const orderId = await prisma.$transaction(async (tx) => {
      // a. Cart load
      const cart = await tx.cart.findUnique({
        where: { userId },
        select: cartForOrderSelect,
      });
      const items = [...(cart?.items ?? [])].sort((a, b) => a.product.id - b.product.id);

      if (items.length === 0) {
        throw ApiError.badRequest('Your cart is empty');
      }

      // b. Pre-check: saari problems ek saath
      const problems = items.flatMap(({ product, quantity }) => {
        if (!isProductVisible(product)) {
          return [{ productId: product.id, name: product.name, code: 'UNAVAILABLE' }];
        }
        if (product.stock < 1) {
          return [{ productId: product.id, name: product.name, code: 'OUT_OF_STOCK' }];
        }
        if (quantity > product.stock) {
          return [
            {
              productId: product.id,
              name: product.name,
              code: 'INSUFFICIENT_STOCK',
              availableQuantity: product.stock,
            },
          ];
        }
        return [];
      });

      if (problems.length > 0) {
        throw new ApiError(
          HTTP_STATUS.CONFLICT,
          'Some items in your cart are not available. Please review your cart',
          problems,
        );
      }

      // c. Claim: cart ka maalik sirf ek request
      const claimed = await tx.cartItem.deleteMany({
        where: { id: { in: items.map((item) => item.id) }, cart: { userId } },
      });
      if (claimed.count !== items.length) {
        throw ApiError.conflict('Your cart was changed. Please review it and try again');
      }

      // d. Atomic stock decrement (productId ke order me)
      for (const { product, quantity } of items) {
        const result = await tx.product.updateMany({
          where: {
            id: product.id,
            isActive: true,
            deletedAt: null,
            stock: { gte: quantity },
          },
          data: { stock: { decrement: quantity } },
        });

        if (result.count === 0) {
          throw ApiError.conflict(
            `"${product.name}" just went out of stock. Please review your cart`,
          );
        }
      }

      // e. Totals (Decimal)
      const orderItems = items.map(({ product, quantity }) => ({
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        productImageKey: product.images[0]?.key ?? null,
        unitPrice: product.price,
        quantity,
        lineTotal: product.price.mul(quantity),
      }));

      const subtotal = orderItems.reduce(
        (sum, item) => sum.add(item.lineTotal),
        new Prisma.Decimal(0),
      );
      const discountAmount = new Prisma.Decimal(0);
      const shippingFee = subtotal.gte(FREE_SHIPPING_THRESHOLD)
        ? new Prisma.Decimal(0)
        : new Prisma.Decimal(SHIPPING_FEE);
      const totalAmount = subtotal.sub(discountAmount).add(shippingFee);

      // f. Order + items + history
      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          paymentMethod: input.paymentMethod,
          subtotal,
          discountAmount,
          shippingFee,
          totalAmount,
          shipFullName: address.fullName,
          shipPhone: address.phone,
          shipLine1: address.line1,
          shipLine2: address.line2,
          shipCity: address.city,
          shipState: address.state,
          shipPincode: address.pincode,
          notes: input.notes,
          items: { create: orderItems },
          statusHistory: {
            create: { toStatus: 'PENDING', note: 'Order placed', changedById: userId },
          },
        },
        select: { id: true },
      });

      return order.id;
    });

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: orderSelect,
    });

    return toOrderResponse(order);
  },

  async list(userId: number, query: ListOrdersQuery) {
    const where: Prisma.OrderWhereInput = { userId };

    if (query.status) {
      where.status = query.status;
    }

    const [orders, totalItems] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...getSkipTake(query),
        select: orderListSelect,
      }),
      prisma.order.count({ where }),
    ]);

    return {
      orders: orders.map(toOrderListItem),
      meta: buildPaginationMeta(totalItems, query),
    };
  },

  getById: fetchOrderDetail,

  async cancel(userId: number, orderId: number, input: CancelOrderInput) {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          items: { select: { productId: true, quantity: true } },
        },
      });

      if (!order) {
        throw ApiError.notFound('Order not found');
      }
      if (order.status === OrderStatus.CANCELLED) {
        throw ApiError.conflict('This order is already cancelled');
      }
      if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.status)) {
        throw ApiError.conflict('This order can no longer be cancelled');
      }
      if (order.paymentStatus === PaymentStatus.PAID) {
        throw ApiError.conflict('Paid orders cannot be cancelled online. Please contact support');
      }

      const claimed = await tx.order.updateMany({
        where: {
          id: order.id,
          status: { in: CUSTOMER_CANCELLABLE_STATUSES },
          paymentStatus: { not: PaymentStatus.PAID },
        },
        data: {
          status: OrderStatus.CANCELLED,
        },
      });

      if (claimed.count === 0) {
        throw ApiError.conflict('Order status has changed. Please refresh and try again');
      }

      await restoreStock(tx, order.items);

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: OrderStatus.CANCELLED,
          note: input.reason ?? 'Cancelled by customer',
          changedById: userId,
        },
      });

      return fetchOrderDetail(userId, orderId);
    });
  },
};
