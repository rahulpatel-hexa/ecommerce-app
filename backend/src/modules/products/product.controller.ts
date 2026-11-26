import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { productService } from './product.service';
import { CreateProductInput } from './product.validation';

export const productController = {
  create: asyncHandler(async (req, res) => {
    const input: CreateProductInput = req.body;
    const product = await productService.create(input);
    ApiResponse.created(res, product, 'Product created successfully');
  }),
};
