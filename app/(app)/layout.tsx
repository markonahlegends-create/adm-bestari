import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  return (
    <div className="app-shell flex min-h-screen">
      <Sidebar user={{ name: session.name, role: session.role }} />
      <div className="print-area flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
