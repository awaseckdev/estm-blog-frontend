import { categoryRepository } from "@/features/categories/category-repository";
import { topicRepository } from "@/features/topics/topic-repository";
import type { Category, Topic } from "@/domain/blog";
import { PublicApiError } from "@/data/public-api";
import { BlogIndexTemplate } from "@/components/templates/blog-index-template/blog-index-template";
import { PublicContentError } from "@/components/organisms/public-content-error/public-content-error";

export default async function Home() {
  let categories: Category[];
  let topics: Topic[];
  try {
    [categories, topics] = await Promise.all([
      categoryRepository.list(),
      topicRepository.list(),
    ]);
  } catch (error) {
    if (error instanceof PublicApiError) {
      return <PublicContentError retryHref="/" />;
    }
    throw error;
  }

  return <BlogIndexTemplate categories={categories} topics={topics} />;
}
