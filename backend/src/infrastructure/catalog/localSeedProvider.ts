import type { Product } from '@catalogue/shared';
import type { ProductCatalogProvider } from '../../domain/ports/productCatalog.js';
import {
  normalizeProduct,
  type RawCatalogItem,
} from './normalizeProduct.js';
import { SEED_CATALOG_ITEMS } from './seedProducts.js';

export class LocalSeedProductProvider implements ProductCatalogProvider {
  readonly name = 'local-seed';
  private readonly products: Product[];

  constructor(items: RawCatalogItem[] = SEED_CATALOG_ITEMS) {
    this.products = items.map(normalizeProduct);
  }

  async getAllProducts(): Promise<Product[]> {
    return this.products;
  }

  async getProductById(id: number): Promise<Product | null> {
    return this.products.find((item) => item.id === id) ?? null;
  }
}
