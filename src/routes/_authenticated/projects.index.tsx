import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createProject } from "@/lib/promptci.functions";
import { toast } from "sonner";
import { Plus, FolderKanban } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/projects/")({
  head: () => ({ meta: [{ title: "Projects — PromptCI" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const q = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("projects").select("*").order("created_at",{ascending:false});
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">Group related prompts under a project.</p>
        </div>
        <NewProjectDialog />
      </div>

      {q.isLoading ? <SkeletonGrid /> : (q.data?.length ?? 0) === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {q.data!.map((p) => (
            <Link key={p.id} to="/projects/$projectId" params={{ projectId: p.id }}>
              <Card className="group cursor-pointer p-5 transition-colors hover:bg-muted/40">
                <div className="flex items-start justify-between">
                  <FolderKanban className="h-5 w-5 text-muted-foreground" />
                  <Badge variant="outline" className="capitalize">{p.environment}</Badge>
                </div>
                <h3 className="mt-4 font-semibold">{p.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description || "No description"}</p>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex gap-1">{(p.tags ?? []).slice(0,3).map((t:string)=><Badge key={t} variant="secondary" className="font-normal">{t}</Badge>)}</div>
                  <span>{formatDistanceToNow(new Date(p.created_at),{addSuffix:true})}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({length:6}).map((_,i)=><Card key={i} className="h-40 animate-pulse bg-muted/30"/>) }
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="grid place-items-center p-16 text-center">
      <FolderKanban className="h-10 w-10 text-muted-foreground" />
      <h3 className="mt-4 font-semibold">No projects yet</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">Create your first project to start versioning prompts.</p>
      <NewProjectDialog />
    </Card>
  );
}

function NewProjectDialog() {
  const [open, setOpen] = useState(false);
  const create = useServerFn(createProject);
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSubmitting(true);
    try {
      await create({ data: {
        name: String(fd.get("name")),
        description: String(fd.get("description") || ""),
        environment: (fd.get("environment") as any) || "development",
        tags: String(fd.get("tags") || "").split(",").map(s=>s.trim()).filter(Boolean),
      }});
      toast.success("Project created");
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4"/>New project</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Create project</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="name">Name</Label><Input id="name" name="name" required maxLength={100} placeholder="Customer Support Bot"/></div>
          <div className="space-y-1.5"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" maxLength={500} placeholder="What does this project cover?"/></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Environment</Label>
              <Select name="environment" defaultValue="development">
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label htmlFor="tags">Tags (comma-separated)</Label><Input id="tags" name="tags" placeholder="support, b2c"/></div>
          </div>
          <DialogFooter><Button type="submit" disabled={submitting}>Create</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}