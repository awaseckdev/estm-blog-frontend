import { categories as demoCategories } from "@/data/demo-content";
import { createPublicApiClient, getPublicApiBaseUrl } from "@/data/public-api";
import type { Category } from "@/domain/blog";

export interface CategoryRepository {
  list(): Promise<Category[]>;
}

export const demoCategoryRepository: CategoryRepository = {
  async list() {
    return demoCategories;
  },
};

export const categoryRepository: CategoryRepository = {
  async list() {
    const baseUrl = getPublicApiBaseUrl();
    if (!baseUrl) return demoCategoryRepository.list();
    return createPublicApiClient(baseUrl).listCategories();
  },
};
