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
