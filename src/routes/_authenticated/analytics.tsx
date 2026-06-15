import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — PromptCI" }] }),
  component: Analytics,
});

function Analytics() {
  const [range, setRange] = useState<"7"|"30"|"90">("30");
  const since = useMemo(()=> new Date(Date.now() - Number(range)*864e5).toISOString(), [range]);

  const q = useQuery({
    queryKey: ["analytics", range],
    queryFn: async () => {
      const [evals, deps] = await Promise.all([
        supabase.from("evaluations").select("created_at, overall_score, status, prompt_id").gte("created_at", since),
        supabase.from("deployments").select("created_at, status, environment").gte("created_at", since),
      ]);
      return { evals: evals.data ?? [], deps: deps.data ?? [] };
    },
  });

  const series = useMemo(()=>{
    if (!q.data) return [];
    const buckets = new Map<string, { date: string; score: number; runs: number; deploys: number; regressions: number }>();
    for (let i=Number(range)-1;i>=0;i--){
      const d = new Date(Date.now()-i*864e5).toISOString().slice(0,10);
      buckets.set(d, { date: d.slice(5), score: 0, runs: 0, deploys: 0, regressions: 0 });
    }
    const scoreAcc = new Map<string, { total:number; n:number }>();
    for (const e of q.data.evals) {
      const d = e.created_at.slice(0,10).slice(5);
      const b = buckets.get(new Date(e.created_at).toISOString().slice(0,10));
      if (!b) continue;
      b.runs += 1;
      if (e.overall_score!=null){
        const a = scoreAcc.get(b.date) ?? { total:0, n:0 };
        a.total += Number(e.overall_score); a.n += 1;
        scoreAcc.set(b.date, a);
      }
    }
    for (const [k,v] of scoreAcc.entries()) {
      const b = Array.from(buckets.values()).find(x=>x.date===k);
      if (b) b.score = Math.round(v.total/v.n);
    }
    for (const d of q.data.deps) {
      const b = buckets.get(new Date(d.created_at).toISOString().slice(0,10));
      if (!b) continue;
      b.deploys += 1;
      if (d.status === "rolled_back") b.regressions += 1;
    }
    return Array.from(buckets.values());
  }, [q.data, range]);

  const successRate = useMemo(()=>{
    if (!q.data?.deps.length) return 0;
    const ok = q.data.deps.filter(d=>d.status!=="failed" && d.status!=="rolled_back").length;
    return Math.round((ok/q.data.deps.length)*100);
  }, [q.data]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">Prompt performance, evaluations and deployments over time.</p>
        </div>
        <ToggleGroup type="single" value={range} onValueChange={(v)=>v && setRange(v as any)}>
          <ToggleGroupItem value="7">7d</ToggleGroupItem>
          <ToggleGroupItem value="30">30d</ToggleGroupItem>
          <ToggleGroupItem value="90">90d</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatBox label="Evaluations" value={q.data?.evals.length ?? 0}/>
        <StatBox label="Deployments" value={q.data?.deps.length ?? 0}/>
        <StatBox label="Deployment success rate" value={`${successRate}%`}/>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Average prompt score">
          <LineChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }}/>
            <YAxis domain={[0,100]} tick={{ fontSize: 12 }}/>
            <Tooltip/>
            <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot={false}/>
          </LineChart>
        </ChartCard>
        <ChartCard title="Evaluation runs">
          <BarChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
            <XAxis dataKey="date" tick={{ fontSize: 12 }}/>
            <YAxis tick={{ fontSize: 12 }}/>
            <Tooltip/>
            <Bar dataKey="runs" fill="var(--primary)" radius={[3,3,0,0]}/>
          </BarChart>
        </ChartCard>
        <ChartCard title="Deployments">
          <AreaChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
            <XAxis dataKey="date" tick={{ fontSize: 12 }}/>
            <YAxis tick={{ fontSize: 12 }}/>
            <Tooltip/>
            <Area type="monotone" dataKey="deploys" stroke="var(--info)" fill="color-mix(in oklab, var(--info) 20%, transparent)" />
          </AreaChart>
        </ChartCard>
        <ChartCard title="Regressions / Rollbacks">
          <BarChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
            <XAxis dataKey="date" tick={{ fontSize: 12 }}/>
            <YAxis tick={{ fontSize: 12 }}/>
            <Tooltip/>
            <Bar dataKey="regressions" fill="var(--destructive)" radius={[3,3,0,0]}/>
          </BarChart>
        </ChartCard>
      </div>
    </div>
  );
}

function StatBox({ label, value }:{ label:string; value:any }) {
  return (
    <Card><CardContent className="p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold tabular-nums">{value}</div>
    </CardContent></Card>
  );
}

function ChartCard({ title, children }:{ title:string; children: React.ReactElement }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </CardContent>
    </Card>
  );
}