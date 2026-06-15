import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCurrentWorkspace } from "@/lib/workspace";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — PromptCI" }] }),
  component: Settings,
});

function Settings() {
  const ws = useCurrentWorkspace();
  const queryClient = useQueryClient();

  async function saveWs(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ws.data) return;
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("workspaces").update({
      name: String(fd.get("name")),
      organization_name: String(fd.get("org")),
    }).eq("id", ws.data.id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    queryClient.invalidateQueries({ queryKey: ["current-workspace"] });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Workspace and account preferences.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Workspace</CardTitle></CardHeader>
        <CardContent>
          {ws.data && (
            <form onSubmit={saveWs} className="space-y-3">
              <div><Label htmlFor="org">Organization name</Label><Input id="org" name="org" defaultValue={ws.data.organization_name ?? ""}/></div>
              <div><Label htmlFor="name">Workspace name</Label><Input id="name" name="name" defaultValue={ws.data.name}/></div>
              <Button type="submit">Save</Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">AI provider</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>This workspace runs evaluations through the <span className="font-medium">Lovable AI Gateway</span>.</p>
          <p className="text-muted-foreground">Default model: <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">google/gemini-3-flash-preview</code></p>
          <p className="text-muted-foreground">No API keys needed — usage is metered through your Lovable workspace.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Billing</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground">Free plan. Upgrade options coming soon.</p></CardContent>
      </Card>
    </div>
  );
}