import { demoTopics } from "@/data/demo-content";
import { createPublicApiClient, getPublicApiBaseUrl } from "@/data/public-api";
import type { Comment, Topic } from "@/domain/blog";
import { createApiTopicRepository } from "./api-topic-repository";

export interface TopicRepository {
  list(): Promise<Topic[]>;
  findBySlug(slug: string): Promise<Topic | undefined>;
  commentsFor(topicId: string): Promise<Comment[]>;
}

export const demoTopicRepository: TopicRepository = {
  async list() { return demoTopics; },
  async findBySlug(slug) { return demoTopics.find((topic) => topic.slug === slug); },
  async commentsFor() { return []; },
};

export const topicRepository: TopicRepository = {
  async list() {
    const baseUrl = getPublicApiBaseUrl();
    if (!baseUrl) return demoTopicRepository.list();
    return createPublicApiClient(baseUrl).listTopics();
  },

  async findBySlug(slug) {
    const baseUrl = getPublicApiBaseUrl();
    if (!baseUrl) return demoTopicRepository.findBySlug(slug);
    return createApiTopicRepository(createPublicApiClient(baseUrl)).findBySlug(slug);
  },

  async commentsFor(topicId) {
    const baseUrl = getPublicApiBaseUrl();
    if (!baseUrl) return demoTopicRepository.commentsFor(topicId);
    return createPublicApiClient(baseUrl).getComments(topicId);
  },
};
