import { prisma } from '../../config/prisma';
import { MAX_ADDRESSES_PER_USER } from '../../constants/address';
import { ApiError } from '../../utils/ApiError';
import { CreateAddressInput, UpdateAddressInput } from './address.validation';

const addressSelect = {
  id: true,
  fullName: true,
  phone: true,
  line1: true,
  line2: true,
  city: true,
  state: true,
  pincode: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} as const;

const fetchAddresses = (userId: number) =>
  prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    select: addressSelect,
  });

export const addressService = {
  async create(userId: number, input: CreateAddressInput) {
    return prisma.$transaction(async (tx) => {
      const addressCount = await tx.address.count({
        where: { userId },
      });

      if (addressCount >= MAX_ADDRESSES_PER_USER) {
        throw ApiError.badRequest(`You can save at most ${MAX_ADDRESSES_PER_USER} addresses`);
      }

      const makeDefault = input.isDefault || addressCount === 0;

      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          ...input,
          userId,
          isDefault: makeDefault,
        },
        select: addressSelect,
      });
    });
  },

  list: fetchAddresses,

  async update(userId: number, addressId: number, input: UpdateAddressInput) {
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId },
      select: { id: true },
    });

    if (!address) {
      throw ApiError.notFound('Address not found');
    }

    return prisma.address.update({
      where: {
        id: address.id,
      },
      data: {
        ...input,
        line2: input.line2 ?? null,
      },
      select: addressSelect,
    });
  },

  async setDefault(userId: number, addressId: number) {
    await prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: { id: addressId, userId },
        select: { id: true },
      });
      if (!address) {
        throw ApiError.notFound('Address not found');
      }

      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });

      await tx.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      });
    });

    return fetchAddresses(userId);
  },

  async remove(userId: number, addressId: number) {
    await prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: { id: addressId, userId },
        select: { id: true, isDefault: true },
      });

      if (!address) {
        throw ApiError.notFound('Address not found');
      }

      await tx.address.delete({ where: { id: address.id } });

      if (address.isDefault) {
        const nextAddress = await tx.address.findFirst({
          where: { userId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: { id: true },
        });

        if (nextAddress) {
          await tx.address.update({
            where: { id: nextAddress.id },
            data: { isDefault: true },
          });
        }
      }
    });
    return fetchAddresses(userId);
  },
};
