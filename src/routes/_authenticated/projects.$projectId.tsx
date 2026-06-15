import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, FileText, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createPrompt } from "@/lib/promptci.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/projects/$projectId")({
  head: () => ({ meta: [{ title: "Project — PromptCI" }] }),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const project = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase.from("projects").select("*").eq("id", projectId).single();
      if (error) throw error;
      return data;
    },
  });
  const prompts = useQuery({
    queryKey: ["prompts", projectId],
    queryFn: async () => {
      const { data, error } = await supabase.from("prompts").select("*").eq("project_id", projectId).order("created_at",{ascending:false});
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <Link to="/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4"/> Projects
      </Link>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{project.data?.name ?? "Loading..."}</h1>
          <p className="text-sm text-muted-foreground">{project.data?.description}</p>
        </div>
        <NewPromptDialog projectId={projectId} />
      </div>

      {(prompts.data?.length ?? 0) === 0 ? (
        <Card className="grid place-items-center p-16 text-center">
          <FileText className="h-10 w-10 text-muted-foreground"/>
          <h3 className="mt-4 font-semibold">No prompts yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Create your first prompt to start versioning.</p>
          <NewPromptDialog projectId={projectId}/>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Model</th>
                <th className="px-4 py-3 text-left font-medium">Category</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {prompts.data!.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="font-mono text-[10px]">{p.model}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{p.category || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to="/prompts/$promptId" params={{ promptId: p.id }}>
                      <Button size="sm" variant="ghost">Open →</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function NewPromptDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const create = useServerFn(createPrompt);
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSubmitting(true);
    try {
      await create({ data: {
        project_id: projectId,
        name: String(fd.get("name")),
        description: String(fd.get("description")||""),
        model: String(fd.get("model")),
        category: String(fd.get("category")||""),
        initial_content: String(fd.get("content") || "You are a helpful assistant."),
      }});
      toast.success("Prompt created");
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["prompts", projectId] });
    } catch (e:any) { toast.error(e.message); } finally { setSubmitting(false); }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4"/>New prompt</Button></DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Create prompt</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="name">Name</Label><Input id="name" name="name" required/></div>
            <div className="space-y-1.5"><Label htmlFor="category">Category</Label><Input id="category" name="category" placeholder="system, classification..."/></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="description">Description</Label><Input id="description" name="description"/></div>
          <div className="space-y-1.5">
            <Label>Model</Label>
            <Select name="model" defaultValue="google/gemini-3-flash-preview">
              <SelectTrigger><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="google/gemini-3-flash-preview">Gemini 3 Flash (default)</SelectItem>
                <SelectItem value="google/gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                <SelectItem value="google/gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                <SelectItem value="openai/gpt-5">GPT-5</SelectItem>
                <SelectItem value="openai/gpt-5-mini">GPT-5 Mini</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="content">Initial prompt (v1)</Label>
            <Textarea id="content" name="content" rows={6} className="font-mono text-xs" defaultValue="You are a helpful assistant. The user's name is {{customer_name}}."/>
          </div>
          <DialogFooter><Button type="submit" disabled={submitting}>Create</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}