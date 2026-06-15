import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({ meta: [{ title: "Notifications — PromptCI" }] }),
  component: Notifications,
});

function Notifications() {
  const queryClient = useQueryClient();
  const q = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("*").order("created_at",{ascending:false}).limit(100);
      if (error) throw error;
      return data;
    },
  });

  async function markAllRead() {
    await supabase.from("notifications").update({ read: true }).eq("read", false);
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["notifications", "unread"] });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">Recent activity in your workspace.</p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead}>Mark all read</Button>
      </div>

      {(q.data?.length ?? 0) === 0 ? (
        <Card className="grid place-items-center p-16 text-center">
          <Bell className="h-10 w-10 text-muted-foreground"/>
          <p className="mt-4 text-sm text-muted-foreground">You're all caught up.</p>
        </Card>
      ) : (
        <Card>
          <ul className="divide-y">
            {q.data!.map((n)=>(
              <li key={n.id} className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3">
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"/>}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{n.title}</span>
                      {n.type && <Badge variant="outline" className="text-[10px] capitalize">{n.type}</Badge>}
                    </div>
                    {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDistanceToNow(new Date(n.created_at),{addSuffix:true})}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}