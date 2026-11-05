import { EmptyState } from "@vkidon/ui";

type SimplePageProps = {
  title: string;
  emptyTitle: string;
  emptyText: string;
};

export function SimplePage({ title, emptyTitle, emptyText }: SimplePageProps) {
  return (
    <>
      <h1 className="vk-page-title">{title}</h1>
      <EmptyState title={emptyTitle} text={emptyText} />
    </>
  );
}
