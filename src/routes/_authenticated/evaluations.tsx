import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FlaskConical } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/evaluations")({
  head: () => ({ meta: [{ title: "Evaluations — PromptCI" }] }),
  component: EvalsList,
});

function EvalsList() {
  const q = useQuery({
    queryKey: ["all-evals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evaluations")
        .select("*, prompts(id, name), prompt_versions(version_number)")
        .order("created_at",{ascending:false})
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Evaluations</h1>
        <p className="text-sm text-muted-foreground">All evaluation runs across your workspace.</p>
      </div>
      {(q.data?.length ?? 0) === 0 ? (
        <Card className="grid place-items-center p-16 text-center">
          <FlaskConical className="h-10 w-10 text-muted-foreground"/>
          <p className="mt-4 text-sm text-muted-foreground">No evaluations yet. Open a prompt and run one.</p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-3 text-left font-medium">Prompt</th><th className="px-4 py-3 text-left font-medium">Version</th><th className="px-4 py-3 text-left font-medium">Score</th><th className="px-4 py-3 text-left font-medium">Passed</th><th className="px-4 py-3 text-left font-medium">Status</th><th className="px-4 py-3 text-left font-medium">When</th></tr>
            </thead>
            <tbody className="divide-y">
              {q.data!.map((e:any)=>(
                <tr key={e.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3"><Link className="font-medium hover:underline" to="/prompts/$promptId" params={{promptId:e.prompts?.id}}>{e.prompts?.name}</Link></td>
                  <td className="px-4 py-3 font-mono">v{e.prompt_versions?.version_number}</td>
                  <td className="px-4 py-3 tabular-nums font-medium">{e.overall_score ?? "—"}{e.overall_score!=null?"/100":""}</td>
                  <td className="px-4 py-3 tabular-nums">{e.passed_cases}/{e.total_cases}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{e.status}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDistanceToNow(new Date(e.created_at),{addSuffix:true})}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}