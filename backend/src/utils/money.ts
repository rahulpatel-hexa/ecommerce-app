import { Prisma } from '../generated/prisma/client';

export const formatMoney = (value: Prisma.Decimal): string => value.toFixed(2);
