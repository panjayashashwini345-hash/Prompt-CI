import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ChevronLeft, FlaskConical, Rocket, RotateCcw, Save, Play, AlertTriangle, GitCompare } from "lucide-react";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createPromptVersion, deployVersion, rollbackDeployment, runEvaluation } from "@/lib/promptci.functions";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/prompts/$promptId")({
  head: () => ({ meta: [{ title: "Prompt — PromptCI" }] }),
  component: PromptDetail,
});

function PromptDetail() {
  const { promptId } = Route.useParams();
  const prompt = useQuery({
    queryKey: ["prompt", promptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("prompts").select("*, projects(id,name)").eq("id", promptId).single();
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <Link to="/prompts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4"/> Prompts
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{prompt.data?.name ?? "Loading..."}</h1>
        <p className="text-sm text-muted-foreground">
          {prompt.data?.projects?.name} · <Badge variant="outline" className="ml-1 font-mono text-[10px]">{prompt.data?.model}</Badge>
        </p>
      </div>

      <Tabs defaultValue="editor">
        <TabsList>
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="versions">Versions</TabsTrigger>
          <TabsTrigger value="testcases">Test cases</TabsTrigger>
          <TabsTrigger value="evaluations">Evaluations</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
          <TabsTrigger value="deployments">Deployments</TabsTrigger>
        </TabsList>
        <TabsContent value="editor"><EditorTab promptId={promptId} model={prompt.data?.model ?? "google/gemini-3-flash-preview"} /></TabsContent>
        <TabsContent value="versions"><VersionsTab promptId={promptId} /></TabsContent>
        <TabsContent value="testcases"><TestCasesTab promptId={promptId} /></TabsContent>
        <TabsContent value="evaluations"><EvaluationsTab promptId={promptId} model={prompt.data?.model ?? "google/gemini-3-flash-preview"} /></TabsContent>
        <TabsContent value="compare"><CompareTab promptId={promptId} /></TabsContent>
        <TabsContent value="deployments"><DeploymentsTab promptId={promptId} /></TabsContent>
      </Tabs>
    </div>
  );
}

// ---------- EDITOR ----------
function EditorTab({ promptId, model }: { promptId: string; model: string }) {
  const queryClient = useQueryClient();
  const create = useServerFn(createPromptVersion);

  const latest = useQuery({
    queryKey: ["latest-version", promptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("prompt_versions").select("*")
        .eq("prompt_id", promptId).order("version_number",{ascending:false}).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [content, setContent] = useState<string>("");
  const [notes, setNotes] = useState("");
  useMemo(() => { if (latest.data && !content) setContent(latest.data.content); }, [latest.data]);

  const tokens = Math.ceil(content.length / 4);
  const variables = Array.from(new Set((content.match(/\{\{\s*([\w.]+)\s*\}\}/g) ?? []).map((m) => m.replace(/[{}\s]/g, ""))));

  async function save() {
    if (!content.trim()) return toast.error("Prompt content required");
    try {
      const v = await create({ data: { prompt_id: promptId, content, notes, status: "draft" } });
      toast.success(`Saved as v${v.version_number}`);
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["latest-version", promptId] });
      queryClient.invalidateQueries({ queryKey: ["versions", promptId] });
    } catch (e:any) { toast.error(e.message); }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Prompt content</CardTitle>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{content.length} chars</span>
            <span>·</span>
            <span>~{tokens} tokens</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea value={content} onChange={(e)=>setContent(e.target.value)} rows={16} className="font-mono text-sm leading-relaxed"/>
          <Input placeholder="Version notes (what changed?)" value={notes} onChange={(e)=>setNotes(e.target.value)} maxLength={500}/>
          <Button onClick={save}><Save className="mr-2 h-4 w-4"/>Save new version</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Detected variables</CardTitle></CardHeader>
        <CardContent>
          {variables.length === 0 ? (
            <p className="text-sm text-muted-foreground">No variables. Use <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{"{{name}}"}</code> syntax.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {variables.map((v) => <Badge key={v} variant="secondary" className="font-mono">{`{{${v}}}`}</Badge>)}
            </div>
          )}
          <div className="mt-6 space-y-1">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Model</div>
            <Badge variant="outline" className="font-mono text-[10px]">{model}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- VERSIONS ----------
function VersionsTab({ promptId }: { promptId: string }) {
  const versions = useVersions(promptId);
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Version history</CardTitle></CardHeader>
      <CardContent className="p-0">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="px-4 py-3 text-left font-medium">Version</th><th className="px-4 py-3 text-left font-medium">Status</th><th className="px-4 py-3 text-left font-medium">Score</th><th className="px-4 py-3 text-left font-medium">Notes</th><th className="px-4 py-3 text-left font-medium">Created</th></tr>
          </thead>
          <tbody className="divide-y">
            {(versions.data ?? []).map((v) => (
              <tr key={v.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-mono">v{v.version_number}</td>
                <td className="px-4 py-3"><StatusBadge status={v.status}/></td>
                <td className="px-4 py-3 tabular-nums">{v.avg_score != null ? `${Math.round(Number(v.avg_score))}/100` : "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{v.notes || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDistanceToNow(new Date(v.created_at),{addSuffix:true})}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    testing: "bg-info/10 text-info border-info/20",
    approved: "bg-success/10 text-success border-success/20",
    deployed: "bg-primary text-primary-foreground",
    archived: "bg-muted text-muted-foreground",
  };
  return <Badge variant="outline" className={`capitalize ${map[status] ?? ""}`}>{status}</Badge>;
}

function useVersions(promptId: string) {
  return useQuery({
    queryKey: ["versions", promptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("prompt_versions").select("*")
        .eq("prompt_id", promptId).order("version_number",{ascending:false});
      if (error) throw error;
      return data;
    },
  });
}

// ---------- TEST CASES ----------
function TestCasesTab({ promptId }: { promptId: string }) {
  const queryClient = useQueryClient();
  const q = useQuery({
    queryKey: ["testcases", promptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("test_cases").select("*").eq("prompt_id", promptId).order("created_at",{ascending:false});
      if (error) throw error;
      return data;
    },
  });

  async function addTC(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { data: prompt } = await supabase.from("prompts").select("workspace_id").eq("id", promptId).single();
    const { data: { user } } = await supabase.auth.getUser();
    if (!prompt || !user) return;
    const { error } = await supabase.from("test_cases").insert({
      prompt_id: promptId, workspace_id: prompt.workspace_id,
      input: String(fd.get("input")), expected_output: String(fd.get("expected")),
      priority: String(fd.get("priority")||"medium"),
      tags: String(fd.get("tags")||"").split(",").map(s=>s.trim()).filter(Boolean),
      created_by: user.id,
    });
    if (error) return toast.error(error.message);
    toast.success("Test case added");
    (e.currentTarget as HTMLFormElement).reset();
    queryClient.invalidateQueries({ queryKey: ["testcases", promptId] });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle className="text-base">Test cases</CardTitle></CardHeader>
        <CardContent className="p-0">
          {(q.data?.length ?? 0) === 0 ? (
            <div className="grid place-items-center p-12 text-sm text-muted-foreground">No test cases yet.</div>
          ) : (
            <ul className="divide-y">
              {q.data!.map((tc) => (
                <li key={tc.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="capitalize">{tc.priority}</Badge>
                    <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(tc.created_at),{addSuffix:true})}</span>
                  </div>
                  <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                    <div><div className="text-xs font-medium uppercase text-muted-foreground">Input</div><p className="mt-1">{tc.input}</p></div>
                    <div><div className="text-xs font-medium uppercase text-muted-foreground">Expected</div><p className="mt-1">{tc.expected_output}</p></div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Add test case</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addTC} className="space-y-3">
            <div><Label htmlFor="input">Input</Label><Textarea id="input" name="input" required rows={3}/></div>
            <div><Label htmlFor="expected">Expected output</Label><Textarea id="expected" name="expected" required rows={3}/></div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <Label>Priority</Label>
                <Select name="priority" defaultValue="medium">
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="tags">Tags</Label><Input id="tags" name="tags"/></div>
            </div>
            <Button type="submit" className="w-full">Add</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- EVALUATIONS ----------
function EvaluationsTab({ promptId, model }: { promptId: string; model: string }) {
  const queryClient = useQueryClient();
  const versions = useVersions(promptId);
  const evals = useQuery({
    queryKey: ["evals", promptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("evaluations").select("*, prompt_versions(version_number)")
        .eq("prompt_id", promptId).order("created_at",{ascending:false});
      if (error) throw error;
      return data;
    },
  });
  const run = useServerFn(runEvaluation);
  const [running, setRunning] = useState(false);
  const [pickedVersion, setPickedVersion] = useState<string>("");

  async function start() {
    const versionId = pickedVersion || versions.data?.[0]?.id;
    if (!versionId) return toast.error("No version selected");
    setRunning(true);
    try {
      const r = await run({ data: { prompt_version_id: versionId, model } });
      toast.success(`Evaluation done — score ${r.overall}/100 (${r.passed}/${r.total} passed)`);
      queryClient.invalidateQueries({ queryKey: ["evals", promptId] });
      queryClient.invalidateQueries({ queryKey: ["versions", promptId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch (e:any) { toast.error(e.message); }
    finally { setRunning(false); }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-3 p-4">
          <div className="space-y-1.5">
            <Label>Version to evaluate</Label>
            <Select value={pickedVersion} onValueChange={setPickedVersion}>
              <SelectTrigger className="w-64"><SelectValue placeholder="Latest version"/></SelectTrigger>
              <SelectContent>
                {(versions.data ?? []).map((v)=>(<SelectItem key={v.id} value={v.id}>v{v.version_number} · {v.status}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={start} disabled={running}><Play className="mr-2 h-4 w-4"/>{running ? "Running..." : "Run evaluation"}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Evaluation history</CardTitle></CardHeader>
        <CardContent className="p-0">
          {(evals.data?.length ?? 0) === 0 ? (
            <div className="grid place-items-center p-12 text-sm text-muted-foreground"><FlaskConical className="mb-3 h-8 w-8"/>No evaluations yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-3 text-left font-medium">Version</th><th className="px-4 py-3 text-left font-medium">Score</th><th className="px-4 py-3 text-left font-medium">Passed</th><th className="px-4 py-3 text-left font-medium">Status</th><th className="px-4 py-3 text-left font-medium">When</th></tr>
              </thead>
              <tbody className="divide-y">
                {evals.data!.map((e:any)=>(
                  <tr key={e.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono">v{e.prompt_versions?.version_number}</td>
                    <td className="px-4 py-3 tabular-nums font-medium">{e.overall_score != null ? `${e.overall_score}/100` : "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{e.passed_cases}/{e.total_cases}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{e.status}</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDistanceToNow(new Date(e.created_at),{addSuffix:true})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- COMPARE ----------
function CompareTab({ promptId }: { promptId: string }) {
  const versions = useVersions(promptId);
  const [a, setA] = useState<string>("");
  const [b, setB] = useState<string>("");
  const vA = versions.data?.find((v)=>v.id===a);
  const vB = versions.data?.find((v)=>v.id===b);
  const winner = vA?.avg_score != null && vB?.avg_score != null
    ? (Number(vA.avg_score) > Number(vB.avg_score) ? "A" : Number(vB.avg_score) > Number(vA.avg_score) ? "B" : "tie")
    : null;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
          <VersionPicker label="Version A" value={a} onChange={setA} versions={versions.data ?? []}/>
          <VersionPicker label="Version B" value={b} onChange={setB} versions={versions.data ?? []}/>
        </CardContent>
      </Card>
      {vA && vB && (
        <div className="grid gap-4 md:grid-cols-2">
          <CompareCard side="A" v={vA} winner={winner==="A"}/>
          <CompareCard side="B" v={vB} winner={winner==="B"}/>
        </div>
      )}
      {!vA || !vB ? (
        <Card className="grid place-items-center p-12 text-sm text-muted-foreground"><GitCompare className="mb-3 h-8 w-8"/>Pick two versions to compare.</Card>
      ) : null}
    </div>
  );
}

function VersionPicker({ label, value, onChange, versions }:{ label:string; value:string; onChange:(v:string)=>void; versions:any[] }) {
  return (
    <div>
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue placeholder="Choose version"/></SelectTrigger>
        <SelectContent>{versions.map(v=>(<SelectItem key={v.id} value={v.id}>v{v.version_number} {v.avg_score!=null?`· ${Math.round(Number(v.avg_score))}`:""}</SelectItem>))}</SelectContent>
      </Select>
    </div>
  );
}

function CompareCard({ side, v, winner }:{ side:string; v:any; winner:boolean }) {
  return (
    <Card className={winner ? "ring-2 ring-success" : ""}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Version {side} — v{v.version_number}</CardTitle>
        {winner && <Badge className="bg-success text-white">Winner</Badge>}
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-2xl font-semibold tabular-nums">{v.avg_score != null ? `${Math.round(Number(v.avg_score))}/100` : "Not scored"}</div>
        <pre className="whitespace-pre-wrap rounded-md border bg-muted/30 p-3 font-mono text-xs">{v.content}</pre>
        {v.notes && <p className="text-xs text-muted-foreground">{v.notes}</p>}
      </CardContent>
    </Card>
  );
}

// ---------- DEPLOYMENTS ----------
function DeploymentsTab({ promptId }: { promptId: string }) {
  const queryClient = useQueryClient();
  const deps = useQuery({
    queryKey: ["deployments", promptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("deployments").select("*, prompt_versions(version_number, avg_score)")
        .eq("prompt_id", promptId).order("created_at",{ascending:false});
      if (error) throw error;
      return data;
    },
  });
  const versions = useVersions(promptId);
  const deploy = useServerFn(deployVersion);
  const rollback = useServerFn(rollbackDeployment);

  const active = (deps.data ?? []).filter(d=>d.status==="active");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        {(["development","staging","production"] as const).map(env => {
          const cur = active.find(d=>d.environment===env);
          return (
            <Card key={env}>
              <CardHeader><CardTitle className="text-sm capitalize">{env}</CardTitle></CardHeader>
              <CardContent>
                {cur ? (
                  <div className="space-y-2">
                    <div className="text-2xl font-semibold">v{(cur as any).prompt_versions?.version_number}</div>
                    <Badge variant="outline">Score {Math.round(Number((cur as any).prompt_versions?.avg_score ?? 0))}/100</Badge>
                    <div className="text-xs text-muted-foreground">Deployed {formatDistanceToNow(new Date(cur.created_at),{addSuffix:true})}</div>
                  </div>
                ) : <p className="text-sm text-muted-foreground">No active deployment.</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <DeployDialog
        versions={versions.data ?? []}
        onDeploy={async (vid, env, force) => {
          try {
            await deploy({ data: { prompt_version_id: vid, environment: env, force } });
            toast.success(`Deployed to ${env}`);
            queryClient.invalidateQueries({ queryKey: ["deployments", promptId] });
            queryClient.invalidateQueries({ queryKey: ["versions", promptId] });
          } catch (e:any) {
            if (String(e.message).startsWith("Regression detected")) {
              toast.warning(e.message);
              throw e;
            }
            toast.error(e.message);
          }
        }}
      />

      <Card>
        <CardHeader><CardTitle className="text-base">Deployment history</CardTitle></CardHeader>
        <CardContent className="p-0">
          {(deps.data?.length ?? 0) === 0 ? (
            <div className="grid place-items-center p-12 text-sm text-muted-foreground"><Rocket className="mb-3 h-8 w-8"/>No deployments yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-3 text-left font-medium">Version</th><th className="px-4 py-3 text-left font-medium">Environment</th><th className="px-4 py-3 text-left font-medium">Status</th><th className="px-4 py-3 text-left font-medium">When</th><th className="px-4 py-3"></th></tr>
              </thead>
              <tbody className="divide-y">
                {deps.data!.map((d:any)=>(
                  <tr key={d.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono">v{d.prompt_versions?.version_number}</td>
                    <td className="px-4 py-3 capitalize">{d.environment}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{d.status}</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDistanceToNow(new Date(d.created_at),{addSuffix:true})}</td>
                    <td className="px-4 py-3 text-right">
                      {d.status === "active" && (
                        <RollbackButton
                          onConfirm={async (toVid) => {
                            try {
                              await rollback({ data: { prompt_id: promptId, environment: d.environment, to_version_id: toVid }});
                              toast.success("Rolled back");
                              queryClient.invalidateQueries({ queryKey: ["deployments", promptId] });
                            } catch (e:any) { toast.error(e.message); }
                          }}
                          versions={(versions.data ?? []).filter(v=>v.id !== d.prompt_version_id)}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DeployDialog({ versions, onDeploy }: { versions: any[]; onDeploy: (versionId: string, env: "development"|"staging"|"production", force: boolean) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [vid, setVid] = useState("");
  const [env, setEnv] = useState<"development"|"staging"|"production">("staging");
  const [busy, setBusy] = useState(false);
  const [regression, setRegression] = useState<string | null>(null);

  async function go(force = false) {
    setBusy(true); setRegression(null);
    try { await onDeploy(vid, env, force); setOpen(false); }
    catch (e:any) {
      if (String(e.message).startsWith("Regression detected")) setRegression(e.message);
    }
    finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={(o)=>{ setOpen(o); if(!o) setRegression(null); }}>
      <DialogTrigger asChild><Button><Rocket className="mr-2 h-4 w-4"/>Deploy a version</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Deploy prompt version</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Version</Label>
            <Select value={vid} onValueChange={setVid}>
              <SelectTrigger><SelectValue placeholder="Choose version"/></SelectTrigger>
              <SelectContent>{versions.map(v=>(<SelectItem key={v.id} value={v.id}>v{v.version_number} {v.avg_score!=null?`· score ${Math.round(Number(v.avg_score))}`:""}</SelectItem>))}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Environment</Label>
            <Select value={env} onValueChange={(v:any)=>setEnv(v)}>
              <SelectTrigger><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="development">Development</SelectItem>
                <SelectItem value="staging">Staging</SelectItem>
                <SelectItem value="production">Production</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {regression && (
            <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>
              <div>
                <div className="font-medium">Regression blocked</div>
                <div className="mt-1 opacity-80">{regression}</div>
                <Button size="sm" variant="outline" className="mt-2" onClick={()=>go(true)} disabled={busy}>Deploy anyway</Button>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button onClick={()=>go(false)} disabled={!vid || busy}>Deploy</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RollbackButton({ versions, onConfirm }: { versions: any[]; onConfirm: (vid: string)=>Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [vid, setVid] = useState("");
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm"><RotateCcw className="mr-1.5 h-3.5 w-3.5"/>Rollback</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Roll back deployment?</AlertDialogTitle>
          <AlertDialogDescription>Choose the version to restore. The current deployment will be marked as rolled back.</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="my-2">
          <Select value={vid} onValueChange={setVid}>
            <SelectTrigger><SelectValue placeholder="Select version"/></SelectTrigger>
            <SelectContent>{versions.map(v=>(<SelectItem key={v.id} value={v.id}>v{v.version_number}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={!vid} onClick={async ()=>{ await onConfirm(vid); setOpen(false); }}>Confirm rollback</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}