import { Prisma } from '../../generated/prisma/client';
import { getProductImageUrl } from '../../services/storage.service';
import { formatMoney } from '../../utils/money';

export const orderSelect = {
  id: true,
  orderNumber: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  subtotal: true,
  discountAmount: true,
  shippingFee: true,
  totalAmount: true,
  shipFullName: true,
  shipPhone: true,
  shipLine1: true,
  shipLine2: true,
  shipCity: true,
  shipState: true,
  shipPincode: true,
  notes: true,
  createdAt: true,
  items: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      productId: true,
      productName: true,
      productSlug: true,
      productImageKey: true,
      unitPrice: true,
      quantity: true,
      lineTotal: true,
    },
  },
} satisfies Prisma.OrderSelect;

export type OrderRow = Prisma.OrderGetPayload<{ select: typeof orderSelect }>;

export const toOrderResponse = (order: OrderRow) => ({
  id: order.id,
  orderNumber: order.orderNumber,
  status: order.status,
  paymentStatus: order.paymentStatus,
  paymentMethod: order.paymentMethod,
  subtotal: formatMoney(order.subtotal),
  discountAmount: formatMoney(order.discountAmount),
  shippingFee: formatMoney(order.shippingFee),
  totalAmount: formatMoney(order.totalAmount),
  shippingAddress: {
    fullName: order.shipFullName,
    phone: order.shipPhone,
    line1: order.shipLine1,
    line2: order.shipLine2,
    city: order.shipCity,
    state: order.shipState,
    pincode: order.shipPincode,
  },
  notes: order.notes,
  items: order.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    name: item.productName,
    slug: item.productSlug,
    imageUrl: item.productImageKey ? getProductImageUrl(item.productImageKey) : null,
    unitPrice: formatMoney(item.unitPrice),
    quantity: item.quantity,
    lineTotal: formatMoney(item.lineTotal),
  })),
  createdAt: order.createdAt,
});

export const orderListSelect = {
  id: true,
  orderNumber: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  totalAmount: true,
  createdAt: true,
  _count: { select: { items: true } },
  items: {
    orderBy: { id: 'asc' },
    take: 3,
    select: {
      id: true,
      productName: true,
      productImageKey: true,
      quantity: true,
    },
  },
} satisfies Prisma.OrderSelect;

export type OrderListRow = Prisma.OrderGetPayload<{ select: typeof orderListSelect }>;

export const toOrderListItem = (order: OrderListRow) => ({
  id: order.id,
  orderNumber: order.orderNumber,
  status: order.status,
  paymentStatus: order.paymentStatus,
  paymentMethod: order.paymentMethod,
  totalAmount: formatMoney(order.totalAmount),
  itemCount: order._count.items,
  previewItems: order.items.map((item) => ({
    id: item.id,
    name: item.productName,
    imageUrl: item.productImageKey ? getProductImageUrl(item.productImageKey) : null,
    quantity: item.quantity,
  })),
  createdAt: order.createdAt,
});

export const orderDetailSelect = {
  ...orderSelect,
  statusHistory: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      toStatus: true,
      createdAt: true,
    },
  },
} satisfies Prisma.OrderSelect;

export type OrderDetailRow = Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>;

export const toOrderDetailResponse = (order: OrderDetailRow) => ({
  ...toOrderResponse(order),
  statusHistory: order.statusHistory.map((entry) => ({
    status: entry.toStatus,
    at: entry.createdAt,
  })),
});

// For Admin

export const adminOrderListSelect = {
  id: true,
  orderNumber: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  totalAmount: true,
  shipCity: true,
  shipState: true,
  createdAt: true,
  _count: { select: { items: true } },
  user: {
    select: { id: true, name: true, email: true, phone: true },
  },
} satisfies Prisma.OrderSelect;

export type AdminOrderListRow = Prisma.OrderGetPayload<{
  select: typeof adminOrderListSelect;
}>;

export const toAdminOrderListItem = (order: AdminOrderListRow) => ({
  id: order.id,
  orderNumber: order.orderNumber,
  status: order.status,
  paymentStatus: order.paymentStatus,
  paymentMethod: order.paymentMethod,
  totalAmount: formatMoney(order.totalAmount),
  itemCount: order._count.items,
  customer: order.user,
  shippingCity: order.shipCity,
  shippingState: order.shipState,
  createdAt: order.createdAt,
});

export const adminOrderDetailSelect = {
  ...orderSelect,
  user: {
    select: { id: true, name: true, email: true, phone: true },
  },
  statusHistory: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      note: true,
      createdAt: true,
      changedBy: {
        select: { id: true, name: true, role: true },
      },
    },
  },
} satisfies Prisma.OrderSelect;

export type AdminOrderDetailRow = Prisma.OrderGetPayload<{
  select: typeof adminOrderDetailSelect;
}>;

export const toAdminOrderDetailResponse = (order: AdminOrderDetailRow) => ({
  ...toOrderResponse(order),
  customer: order.user,
  statusHistory: order.statusHistory.map((entry) => ({
    id: entry.id,
    fromStatus: entry.fromStatus,
    toStatus: entry.toStatus,
    note: entry.note,
    changedBy: entry.changedBy,
    at: entry.createdAt,
  })),
});
