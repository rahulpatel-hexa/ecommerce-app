import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { startOfDayIST, startOfNextDayIST } from '../../utils/date';
import { buildPaginationMeta, getSkipTake } from '../../utils/pagination';
import {
  adminOrderDetailSelect,
  adminOrderListSelect,
  toAdminOrderDetailResponse,
  toAdminOrderListItem,
} from './order.mapper';
import { ListAdminOrdersQuery } from './order.admin.validation';
import { ApiError } from '../../utils/ApiError';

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

  async getById(orderId: number) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: adminOrderDetailSelect,
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    return toAdminOrderDetailResponse(order);
  },
};
