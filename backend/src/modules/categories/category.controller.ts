import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { categoryService } from './category.service';
import {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput,
} from './category.validation';

export const categoryController = {
  create: asyncHandler(async (req, res) => {
    const input: CreateCategoryInput = req.body;
    const category = await categoryService.create(input);
    ApiResponse.created(res, category, 'Category created successfully');
  }),

  list: asyncHandler(async (_req, res) => {
    const query: ListCategoriesQuery = res.locals.query;
    const { categories, meta } = await categoryService.list(query);
    ApiResponse.paginated(res, categories, meta, 'Categories fetched successfully');
  }),

  getBySlug: asyncHandler(async (req, res) => {
    const category = await categoryService.getBySlug(String(req.params.slug));
    ApiResponse.success(res, category, 'Category fetched successfully');
  }),

  update: asyncHandler(async (req, res) => {
    const input: UpdateCategoryInput = req.body;
    const category = await categoryService.update(Number(req.params.id), input);
    ApiResponse.success(res, category, 'Category updated successfully');
  }),

  remove: asyncHandler(async (req, res) => {
    await categoryService.remove(Number(req.params.id));
    ApiResponse.success(res, null, 'Category deleted successfully');
  }),
};
