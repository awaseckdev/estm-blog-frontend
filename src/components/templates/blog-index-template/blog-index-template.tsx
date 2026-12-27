import type { Category, Topic } from "@/domain/blog";
import { CategoryNavigation } from "@/components/organisms/category-navigation/category-navigation";
import { TopicList } from "@/components/organisms/topic-list/topic-list";
import styles from "./blog-index-template.module.css";

type BlogIndexTemplateProps = {
  categories: Category[];
  topics: Topic[];
};

export function BlogIndexTemplate({ categories, topics }: BlogIndexTemplateProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.slides} aria-hidden="true">
          <span className={styles.slide} />
          <span className={styles.slide} />
          <span className={styles.slide} />
          <span className={styles.slide} />
        </div>
        <div className={styles.copy}>
          <p className={styles.school}>École supérieure de technologie et de management</p>
          <h1>Blog officiel de l’ESTM</h1>
          <p>Retrouvez les actualités du campus, les projets et les discussions de la communauté ESTM.</p>
        </div>
      </header>
      <main className={styles.main}>
        <CategoryNavigation categories={categories} />
        <TopicList id="contenu" tabIndex={-1} topics={topics} />
      </main>
    </div>
  );
}
