import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/prompts/")({
  head: () => ({ meta: [{ title: "Prompts — PromptCI" }] }),
  component: PromptsList,
});

function PromptsList() {
  const q = useQuery({
    queryKey: ["all-prompts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompts")
        .select("*, projects(name)")
        .order("created_at",{ascending:false});
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Prompts</h1>
        <p className="text-sm text-muted-foreground">All prompts across your projects.</p>
      </div>
      {(q.data?.length ?? 0) === 0 ? (
        <Card className="grid place-items-center p-16 text-center">
          <FileText className="h-10 w-10 text-muted-foreground"/>
          <p className="mt-4 text-sm text-muted-foreground">No prompts yet. Create one inside a project.</p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Project</th>
                <th className="px-4 py-3 text-left font-medium">Model</th>
                <th className="px-4 py-3 text-left font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {q.data!.map((p:any) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link to="/prompts/$promptId" params={{promptId:p.id}} className="font-medium hover:underline">{p.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{p.projects?.name}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="font-mono text-[10px]">{p.model}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDistanceToNow(new Date(p.updated_at),{addSuffix:true})}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}