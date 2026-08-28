import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Board } from "@/types/database";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/dashboard");
  }

  // Fetch the owner's board
  const { data: boardData } = await supabase
    .from("boards")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // If the user has no board yet, send them to onboarding
  if (!boardData) {
    redirect("/onboarding");
  }

  const board = boardData as Board;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar board={board} />
      <main className="flex-1 min-w-0 overflow-y-auto flex flex-col">
        {children}
      </main>
    </div>
  );
}
