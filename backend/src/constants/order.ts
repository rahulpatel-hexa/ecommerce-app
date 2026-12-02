import { OrderStatus } from '../generated/prisma/client';

export const FREE_SHIPPING_THRESHOLD = 500;
export const SHIPPING_FEE = 50;

export const CUSTOMER_CANCELLABLE_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
];
