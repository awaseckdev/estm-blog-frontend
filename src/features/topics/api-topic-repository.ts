import { apiTopicSlug } from "@/data/public-api";
import type { PublicApiClient } from "@/data/public-api";
import type { Comment } from "@/domain/blog";
import type { TopicRepository } from "./topic-repository";

export { apiTopicSlug };

export function createApiTopicRepository(client: PublicApiClient): TopicRepository {
  return {
    async list() {
      return client.listTopics();
    },

    async findBySlug(slug: string) {
      const id = slug.match(/-(\d+)$/)?.[1];
      if (!id) return undefined;

      const topic = await client.getTopic(id);
      return topic.slug === slug ? topic : undefined;
    },

    async commentsFor(topicId: string): Promise<Comment[]> {
      return client.getComments(topicId);
    },
  };
}
