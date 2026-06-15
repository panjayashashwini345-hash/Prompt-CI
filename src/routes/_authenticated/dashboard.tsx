import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FolderKanban, FileText, Rocket, FlaskConical, TrendingUp, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { seedDemoData } from "@/lib/promptci.functions";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — PromptCI" }] }),
  component: Dashboard,
});

function Dashboard() {
  const queryClient = useQueryClient();
  const seed = useServerFn(seedDemoData);

  const stats = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [projects, prompts, deployments, evals, avg, activity] = await Promise.all([
        supabase.from("projects").select("id", { count: "exact", head: true }),
        supabase.from("prompts").select("id", { count: "exact", head: true }),
        supabase.from("deployments").select("id", { count: "exact", head: true }).eq("status","active"),
        supabase.from("evaluations").select("id", { count: "exact", head: true })
          .gte("created_at", new Date(Date.now() - 30*864e5).toISOString()),
        supabase.from("prompt_versions").select("avg_score").not("avg_score","is",null),
        supabase.from("activity_logs").select("*").order("created_at",{ascending:false}).limit(8),
      ]);
      const scores = (avg.data ?? []).map((r:any)=>Number(r.avg_score)).filter(Number.isFinite);
      const avgScore = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : null;
      return {
        projects: projects.count ?? 0,
        prompts: prompts.count ?? 0,
        activeDeployments: deployments.count ?? 0,
        monthlyEvals: evals.count ?? 0,
        avgScore,
        activity: activity.data ?? [],
      };
    },
  });

  async function handleSeed() {
    try { await seed({}); toast.success("Demo data created"); queryClient.invalidateQueries(); }
    catch (e: any) { toast.error(e.message); }
  }

  const isEmpty = !stats.isLoading && (stats.data?.projects ?? 0) === 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your prompts, evaluations, and deployments.</p>
        </div>
        <div className="flex gap-2">
          {isEmpty && <Button variant="outline" onClick={handleSeed}><Sparkles className="mr-2 h-4 w-4"/>Seed demo data</Button>}
          <Link to="/projects"><Button>New project</Button></Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total projects" value={stats.data?.projects ?? 0} icon={FolderKanban} />
        <StatCard label="Total prompts" value={stats.data?.prompts ?? 0} icon={FileText} />
        <StatCard label="Active deployments" value={stats.data?.activeDeployments ?? 0} icon={Rocket} />
        <StatCard label="Evaluations (30d)" value={stats.data?.monthlyEvals ?? 0} icon={FlaskConical} />
        <StatCard label="Avg prompt score" value={stats.data?.avgScore ?? "—"} icon={TrendingUp} suffix={stats.data?.avgScore != null ? "/100" : ""} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent activity</CardTitle></CardHeader>
        <CardContent>
          {(stats.data?.activity ?? []).length === 0 ? (
            <div className="grid place-items-center py-12 text-sm text-muted-foreground">
              No activity yet. Create your first project to get started.
            </div>
          ) : (
            <ul className="divide-y">
              {(stats.data?.activity ?? []).map((a: any) => (
                <li key={a.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="font-mono text-[10px]">{a.action}</Badge>
                    <span className="text-sm">{a.metadata?.name || a.entity_type || "—"}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, suffix }: { label: string; value: any; icon: any; suffix?: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="mt-2 text-2xl font-semibold tabular-nums">{value}{suffix}</div>
      </CardContent>
    </Card>
  );
}