import { useTranslations } from "next-intl";
import { ResourceList } from "@/components/admin/ResourceList";
import { TestQualityOverview } from "@/components/admin/TestQualityOverview";
import { RESOURCES } from "@/lib/admin-resources";

export default function AdminPage() {
  const t = useTranslations();
  const resource = RESOURCES.tests;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t(resource.titleKey)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t(resource.subtitleKey)}</p>
      </div>
      <TestQualityOverview />
      <ResourceList resource={resource} />
    </div>
  );
}
