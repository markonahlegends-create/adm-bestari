import Topbar from "./Topbar";
import { getSession } from "@/lib/auth";

export default async function PageTop({ title, subtitle, searchPlaceholder }: { title: string; subtitle?: string; searchPlaceholder?: string }) {
  const session = await getSession();
  return (
    <Topbar
      title={title}
      subtitle={subtitle}
      user={{ name: session?.name ?? "Pengguna", role: session?.role ?? "staff", username: session?.username }}
      searchPlaceholder={searchPlaceholder}
    />
  );
}
