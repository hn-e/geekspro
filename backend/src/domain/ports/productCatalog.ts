import type { Product } from '@catalogue/shared';

/**
 * Port for reading products regardless of upstream source
 * (Fake Store API, database, headless CMS, etc.).
 */
export interface ProductCatalogProvider {
  readonly name: string;
  getAllProducts(): Promise<Product[]>;
  getProductById(id: number): Promise<Product | null>;
}
