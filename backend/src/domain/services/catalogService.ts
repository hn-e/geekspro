import type {
  CategoriesResponse,
  CategoryDetailResponse,
  CategorySummary,
  FeaturedProductsResponse,
  Product,
  ProductDetailResponse,
  ProductSearchResponse,
} from '@catalogue/shared';
import { NotFoundError } from '../errors.js';
import type { ProductCatalogProvider } from '../ports/productCatalog.js';

function compareByRatingDesc(a: Product, b: Product): number {
  if (b.rating.rate !== a.rating.rate) {
    return b.rating.rate - a.rating.rate;
  }
  if (b.rating.count !== a.rating.count) {
    return b.rating.count - a.rating.count;
  }
  return a.id - b.id;
}

function tokenizeSearchText(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/['’`]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function matchesAllTokens(words: string[], queryTokens: string[]): boolean {
  return queryTokens.every((token) =>
    words.some((word) => word.startsWith(token)),
  );
}

export class CatalogService {
  constructor(
    private readonly catalogProvider: ProductCatalogProvider,
    private readonly featuredProductIds: number[] = [],
  ) {}

  async getFeaturedProducts(limit = 5): Promise<FeaturedProductsResponse> {
    const allProducts = await this.catalogProvider.getAllProducts();
    const byId = new Map(allProducts.map((product) => [product.id, product]));

    const configuredProducts: Product[] = [];
    const seenIds = new Set<number>();

    for (const id of this.featuredProductIds) {
      if (configuredProducts.length >= limit) break;
      const product = byId.get(id);
      if (product && !seenIds.has(product.id)) {
        seenIds.add(product.id);
        configuredProducts.push({ ...product, isFeatured: true });
      }
    }

    const usedConfiguredCuration = configuredProducts.length > 0;

    if (configuredProducts.length < limit) {
      const remainingSorted = [...allProducts]
        .filter((product) => !seenIds.has(product.id))
        .sort(compareByRatingDesc);

      for (const product of remainingSorted) {
        if (configuredProducts.length >= limit) break;
        seenIds.add(product.id);
        configuredProducts.push({ ...product, isFeatured: true });
      }
    }

    return {
      products: configuredProducts,
      curationMode: usedConfiguredCuration ? 'configured' : 'top-rated',
    };
  }

  async getCategories(): Promise<CategoriesResponse> {
    const allProducts = await this.catalogProvider.getAllProducts();
    const grouped = new Map<string, Product[]>();

    for (const product of allProducts) {
      const existing = grouped.get(product.category.slug) ?? [];
      existing.push(product);
      grouped.set(product.category.slug, existing);
    }

    const categories: CategorySummary[] = [];
    for (const [, products] of grouped) {
      const sorted = [...products].sort(compareByRatingDesc);
      const topProduct = sorted[0];
      if (!topProduct) continue;

      categories.push({
        slug: topProduct.category.slug,
        name: topProduct.category.name,
        productCount: products.length,
        previewImage: topProduct.image,
      });
    }

    categories.sort((a, b) => a.name.localeCompare(b.name));
    return { categories };
  }

  async getCategoryDetail(rawSlug: string): Promise<CategoryDetailResponse> {
    const slug = rawSlug.trim().toLowerCase();
    const allProducts = await this.catalogProvider.getAllProducts();
    const matching = allProducts
      .filter((product) => product.category.slug === slug)
      .sort(compareByRatingDesc);

    if (matching.length === 0) {
      throw new NotFoundError(`Category "${rawSlug}" was not found.`);
    }

    // Reserve top-rated spotlight products while keeping remaining items separate.
    const topRatedCount =
      matching.length >= 3 ? 2 : matching.length === 2 ? 1 : matching.length;

    const topRated = matching.slice(0, topRatedCount);
    const additional = matching.slice(topRatedCount);

    return {
      category: matching[0].category,
      topRated,
      additional,
      totalCount: matching.length,
    };
  }

  async searchProducts(rawQuery: string): Promise<ProductSearchResponse> {
    const query = rawQuery.trim();
    const allProducts = await this.catalogProvider.getAllProducts();

    if (!query) {
      return {
        query: '',
        total: allProducts.length,
        products: [...allProducts].sort(compareByRatingDesc),
      };
    }

    const tokens = tokenizeSearchText(query);
    if (tokens.length === 0) {
      return { query, total: 0, products: [] };
    }

    const matches = allProducts.filter((product) => {
      const haystackWords = tokenizeSearchText(
        `${product.title} ${product.description} ${product.category.name} ${product.sku}`,
      );
      return matchesAllTokens(haystackWords, tokens);
    });

    // Prioritize matches in title before description/category matches.
    matches.sort((a, b) => {
      const aTitleWords = tokenizeSearchText(a.title);
      const bTitleWords = tokenizeSearchText(b.title);
      const aInTitle = matchesAllTokens(aTitleWords, tokens) ? 1 : 0;
      const bInTitle = matchesAllTokens(bTitleWords, tokens) ? 1 : 0;
      if (bInTitle !== aInTitle) return bInTitle - aInTitle;
      return compareByRatingDesc(a, b);
    });

    return {
      query,
      total: matches.length,
      products: matches,
    };
  }

  async getProductDetail(id: number): Promise<ProductDetailResponse> {
    const product = await this.catalogProvider.getProductById(id);
    if (!product) {
      throw new NotFoundError(`Product #${id} was not found.`);
    }

    const allProducts = await this.catalogProvider.getAllProducts();
    const related = allProducts
      .filter(
        (candidate) =>
          candidate.id !== product.id &&
          candidate.category.slug === product.category.slug,
      )
      .sort(compareByRatingDesc)
      .slice(0, 4);

    return { product, related };
  }
}
