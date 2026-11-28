import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { productService } from './product.service';
import { CreateProductInput, ListProductsQuery, UpdateProductInput } from './product.validation';

export const productController = {
  create: asyncHandler(async (req, res) => {
    const input: CreateProductInput = req.body;
    const product = await productService.create(input);
    ApiResponse.created(res, product, 'Product created successfully');
  }),

  getBySlug: asyncHandler(async (req, res) => {
    const product = await productService.getBySlug(String(req.params.slug));
    ApiResponse.success(res, product, 'Product fetch successfully');
  }),

  list: asyncHandler(async (req, res) => {
    const query: ListProductsQuery = res.locals.query;
    const { products, meta } = await productService.list(query);
    ApiResponse.paginated(res, products, meta, 'Products fetched successfully');
  }),

  update: asyncHandler(async (req, res) => {
    const input: UpdateProductInput = req.body;
    const product = await productService.update(Number(req.params.id), input);
    ApiResponse.success(res, product, 'Product updated successfully');
  }),

  remove: asyncHandler(async (req, res) => {
    await productService.remove(Number(req.params.id));
    ApiResponse.success(res, null, 'Product deleted successfully');
  }),

  uploadImages: asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const images = await productService.addImages(Number(req.params.id), files);
    ApiResponse.created(res, images, 'Images uploaded successfully');
  }),

  setPrimaryImage: asyncHandler(async (req, res) => {
    const images = await productService.setPrimaryImage(
      Number(req.params.id),
      Number(req.params.imageId),
    );
    ApiResponse.success(res, images, 'Primary image updated successfully');
  }),

  removeImage: asyncHandler(async (req, res) => {
    await productService.removeImage(Number(req.params.id), Number(req.params.imageId));
    ApiResponse.success(res, null, 'Image deleted successfully');
  }),
};
