import { prisma } from '../../config/prisma';
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '../../generated/prisma/client';
import { startOfDayIST, startOfNextDayIST } from '../../utils/date';
import { buildPaginationMeta, getSkipTake } from '../../utils/pagination';
import {
  adminOrderDetailSelect,
  adminOrderListSelect,
  toAdminOrderDetailResponse,
  toAdminOrderListItem,
} from './order.mapper';
import { ListAdminOrdersQuery, UpdateOrderStatusInput } from './order.admin.validation';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { restoreStock } from './order.stock';
import { ORDER_STATUS_TRANSITIONS } from '../../constants/order';

const buildAdminListWhere = (query: ListAdminOrdersQuery): Prisma.OrderWhereInput => {
  const conditions: Prisma.OrderWhereInput[] = [];

  if (query.status) {
    conditions.push({ status: query.status });
  }
  if (query.paymentStatus) {
    conditions.push({ paymentStatus: query.paymentStatus });
  }
  if (query.paymentMethod) {
    conditions.push({ paymentMethod: query.paymentMethod });
  }

  if (query.from || query.to) {
    conditions.push({
      createdAt: {
        gte: query.from ? startOfDayIST(query.from) : undefined,
        lt: query.to ? startOfNextDayIST(query.to) : undefined,
      },
    });
  }

  if (query.search) {
    const contains = { contains: query.search, mode: 'insensitive' } as const;

    conditions.push({
      OR: [
        { orderNumber: contains },
        { shipFullName: contains },
        { shipPhone: contains },
        { user: { name: contains } },
        { user: { email: contains } },
        { user: { phone: contains } },
      ],
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
};

const fetchAdminOrderDetail = async (orderId: number) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: adminOrderDetailSelect,
  });

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  return toAdminOrderDetailResponse(order);
};

export const adminOrderService = {
  async list(query: ListAdminOrdersQuery) {
    const where = buildAdminListWhere(query);

    const [orders, totalItems] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...getSkipTake(query),
        select: adminOrderListSelect,
      }),
      prisma.order.count({ where }),
    ]);

    return {
      orders: orders.map(toAdminOrderListItem),
      meta: buildPaginationMeta(totalItems, query),
    };
  },

  getById: fetchAdminOrderDetail,

  async updateStatus(adminId: number, orderId: number, input: UpdateOrderStatusInput) {
    const target = input.status;

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          paymentMethod: true,
          items: { select: { productId: true, quantity: true } },
        },
      });

      if (!order) {
        throw ApiError.notFound('Order not found');
      }

      if (order.status === target) {
        throw ApiError.conflict(`Order is already ${target}`);
      }

      const allowedStatuses = ORDER_STATUS_TRANSITIONS[order.status];
      if (!allowedStatuses.includes(target)) {
        throw new ApiError(
          HTTP_STATUS.CONFLICT,
          `Cannot change order status from ${order.status} to ${target}`,
          { allowedStatuses },
        );
      }

      const isCancelling = target === OrderStatus.CANCELLED;

      if (isCancelling && order.paymentStatus === PaymentStatus.PAID) {
        throw ApiError.conflict('Paid orders cannot be cancelled until a refund is processed');
      }

      if (
        !isCancelling &&
        order.paymentMethod === PaymentMethod.ONLINE &&
        order.paymentStatus !== PaymentStatus.PAID
      ) {
        throw ApiError.conflict('Online payment is not completed for this order');
      }

      const markCodPaid =
        target === OrderStatus.DELIVERED &&
        order.paymentMethod === PaymentMethod.COD &&
        order.paymentStatus === PaymentStatus.PENDING;

      const claimed = await tx.order.updateMany({
        where: {
          id: order.id,
          status: order.status,
          paymentStatus: order.paymentStatus,
        },
        data: {
          status: target,
          ...(markCodPaid ? { paymentStatus: PaymentStatus.PAID } : {}),
        },
      });

      if (claimed.count === 0) {
        throw ApiError.conflict('Order was updated by someone else. Please refresh and try again');
      }

      if (isCancelling) {
        await restoreStock(tx, order.items);
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: target,
          note: input.note ?? (markCodPaid ? 'Cash collected on delivery' : null),
          changedById: adminId,
        },
      });
    });

    return fetchAdminOrderDetail(orderId);
  },
};
