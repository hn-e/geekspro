import { z } from 'zod';

export const CategorySchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
});
export type Category = z.infer<typeof CategorySchema>;

export const CategorySummarySchema = CategorySchema.extend({
  productCount: z.number().int().nonnegative(),
  previewImage: z.string().url().optional(),
});
export type CategorySummary = z.infer<typeof CategorySummarySchema>;

export const ProductRatingSchema = z.object({
  rate: z.number().min(0).max(5),
  count: z.number().int().nonnegative(),
});
export type ProductRating = z.infer<typeof ProductRatingSchema>;

export const ProductSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(1),
  sku: z.string().min(1),
  title: z.string().min(1),
  price: z.number().nonnegative(),
  currency: z.string().min(3).max(3).default('USD'),
  description: z.string(),
  category: CategorySchema,
  image: z.string().url(),
  rating: ProductRatingSchema,
  isFeatured: z.boolean().optional(),
});
export type Product = z.infer<typeof ProductSchema>;

export const FeaturedProductsResponseSchema = z.object({
  products: z.array(ProductSchema),
  curationMode: z.enum(['configured', 'top-rated']),
});
export type FeaturedProductsResponse = z.infer<typeof FeaturedProductsResponseSchema>;

export const CategoriesResponseSchema = z.object({
  categories: z.array(CategorySummarySchema),
});
export type CategoriesResponse = z.infer<typeof CategoriesResponseSchema>;

export const CategoryDetailResponseSchema = z.object({
  category: CategorySchema,
  topRated: z.array(ProductSchema),
  additional: z.array(ProductSchema),
  totalCount: z.number().int().nonnegative(),
});
export type CategoryDetailResponse = z.infer<typeof CategoryDetailResponseSchema>;

export const ProductSearchResponseSchema = z.object({
  query: z.string(),
  total: z.number().int().nonnegative(),
  products: z.array(ProductSchema),
});
export type ProductSearchResponse = z.infer<typeof ProductSearchResponseSchema>;

export const ProductDetailResponseSchema = z.object({
  product: ProductSchema,
  related: z.array(ProductSchema),
});
export type ProductDetailResponse = z.infer<typeof ProductDetailResponseSchema>;

export const EnquiryRequestSchema = z.object({
  productId: z.coerce
    .number({ invalid_type_error: 'A valid product ID is required' })
    .int()
    .positive('A valid product ID is required'),
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters)')
    .max(100, 'Name must be 100 characters or fewer'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .max(150, 'Email must be 150 characters or fewer'),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number must be 30 characters or fewer')
    .optional()
    .or(z.literal('')),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a whole number' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(999, 'Maximum quantity per enquiry is 999')
    .default(1),
  message: z
    .string()
    .trim()
    .max(2000, 'Message must be 2000 characters or fewer')
    .optional()
    .or(z.literal('')),
});
export type EnquiryRequest = z.infer<typeof EnquiryRequestSchema>;
export type EnquiryFormInput = z.input<typeof EnquiryRequestSchema>;

export const EnquiryResponseSchema = z.object({
  enquiryId: z.string(),
  productId: z.number().int().positive(),
  productTitle: z.string(),
  message: z.string(),
  submittedAt: z.string(),
  deliveryMode: z.enum(['local-inbox', 'smtp']),
});
export type EnquiryResponse = z.infer<typeof EnquiryResponseSchema>;

export const DispatchedEmailSchema = z.object({
  id: z.string(),
  to: z.string(),
  from: z.string(),
  replyTo: z.string().optional(),
  subject: z.string(),
  text: z.string(),
  html: z.string(),
  sentAt: z.string(),
  productId: z.number().int().positive().optional(),
});
export type DispatchedEmail = z.infer<typeof DispatchedEmailSchema>;

export const ApiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.array(z.string())).optional(),
  }),
});
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
