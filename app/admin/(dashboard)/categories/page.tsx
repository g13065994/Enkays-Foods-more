import { TaxonomyManager } from "@/components/admin/TaxonomyManager";
import { PageHeader } from "@/components/admin/ui";
import { requireRole } from "@/lib/permissions";

export default async function CategoriesPage() {
  await requireRole("EDITOR");
  return (
    <>
      <PageHeader title="Categories & brands" note="Hiding one keeps its products." />
      <TaxonomyManager />
    </>
  );
}
