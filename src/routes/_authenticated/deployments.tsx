import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Rocket } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/deployments")({
  head: () => ({ meta: [{ title: "Deployments — PromptCI" }] }),
  component: DeployList,
});

function DeployList() {
  const q = useQuery({
    queryKey: ["all-deployments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deployments")
        .select("*, prompts(id, name), prompt_versions(version_number, avg_score)")
        .order("created_at",{ascending:false}).limit(100);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Deployments</h1>
        <p className="text-sm text-muted-foreground">All prompt deployments across environments.</p>
      </div>
      {(q.data?.length ?? 0) === 0 ? (
        <Card className="grid place-items-center p-16 text-center">
          <Rocket className="h-10 w-10 text-muted-foreground"/>
          <p className="mt-4 text-sm text-muted-foreground">No deployments yet.</p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-3 text-left font-medium">Prompt</th><th className="px-4 py-3 text-left font-medium">Version</th><th className="px-4 py-3 text-left font-medium">Env</th><th className="px-4 py-3 text-left font-medium">Score</th><th className="px-4 py-3 text-left font-medium">Status</th><th className="px-4 py-3 text-left font-medium">When</th></tr>
            </thead>
            <tbody className="divide-y">
              {q.data!.map((d:any)=>(
                <tr key={d.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3"><Link className="font-medium hover:underline" to="/prompts/$promptId" params={{promptId:d.prompts?.id}}>{d.prompts?.name}</Link></td>
                  <td className="px-4 py-3 font-mono">v{d.prompt_versions?.version_number}</td>
                  <td className="px-4 py-3 capitalize">{d.environment}</td>
                  <td className="px-4 py-3 tabular-nums">{d.prompt_versions?.avg_score!=null?Math.round(Number(d.prompt_versions.avg_score)):"—"}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{d.status}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDistanceToNow(new Date(d.created_at),{addSuffix:true})}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}