import { GroupLive } from "@/components/group-live";
import { Shell } from "@/components/shell";
import { Tabs } from "@/components/tabs";
import { getGroup } from "@/lib/group";

export default async function Layout({ children, params }: LayoutProps<"/groups/[id]">) {
  const { id } = await params;
  const { group } = await getGroup(id);
  return (
    <Shell tabs={<Tabs groupId={id} />}>
      <GroupLive groupId={id} />
      <h1 className="break-words">{group.name}</h1>
      {children}
    </Shell>
  );
}
