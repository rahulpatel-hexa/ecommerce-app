import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireUser } from '../../utils/requireUser';
import { addressService } from './address.service';
import { CreateAddressInput, UpdateAddressInput } from './address.validation';

export const addressController = {
  create: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: CreateAddressInput = req.body;
    const address = await addressService.create(user.id, input);
    ApiResponse.created(res, address, 'Address added successfully');
  }),

  list: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const addresses = await addressService.list(user.id);

    res.set('Cache-Control', 'no-store');
    ApiResponse.success(res, addresses, 'Addresses fetched successfully');
  }),

  update: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: UpdateAddressInput = req.body;
    const address = await addressService.update(user.id, Number(req.params.id), input);
    ApiResponse.success(res, address, 'Address updated successfully');
  }),

  setDefault: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const address = await addressService.setDefault(user.id, Number(req.params.id));
    ApiResponse.success(res, address, 'Default address updated successfully');
  }),

  remove: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const addresses = await addressService.remove(user.id, Number(req.params.id));
    ApiResponse.success(res, addresses, 'Address deleted successfully');
  }),
};
