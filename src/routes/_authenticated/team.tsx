import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useCurrentWorkspace } from "@/lib/workspace";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({ meta: [{ title: "Team — PromptCI" }] }),
  component: Team,
});

function Team() {
  const ws = useCurrentWorkspace();
  const queryClient = useQueryClient();
  const members = useQuery({
    enabled: !!ws.data?.id,
    queryKey: ["members", ws.data?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workspace_members")
        .select("id, role, user_id, invited_email, created_at, profiles:user_id(email, full_name)")
        .eq("workspace_id", ws.data!.id);
      if (error) throw error;
      return data;
    },
  });

  const [submitting, setSubmitting] = useState(false);

  async function invite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ws.data) return;
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")).trim().toLowerCase();
    const role = String(fd.get("role"));
    setSubmitting(true);
    const { error } = await supabase.from("workspace_members").insert({
      workspace_id: ws.data.id,
      user_id: ws.data.owner_id, // placeholder — real invite flow would email + map on signup
      invited_email: email,
      role: role as any,
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success(`Invitation recorded for ${email}`);
    (e.currentTarget as HTMLFormElement).reset();
    queryClient.invalidateQueries({ queryKey: ["members", ws.data.id] });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="text-sm text-muted-foreground">Manage workspace members and roles.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Invite member</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={invite} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[240px]"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required/></div>
            <div>
              <Label>Role</Label>
              <Select name="role" defaultValue="developer">
                <SelectTrigger className="w-40"><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="owner">Owner</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="developer">Developer</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={submitting}>Invite</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Members</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-3 text-left font-medium">Name</th><th className="px-4 py-3 text-left font-medium">Email</th><th className="px-4 py-3 text-left font-medium">Role</th></tr>
            </thead>
            <tbody className="divide-y">
              {(members.data ?? []).map((m: any) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">{m.profiles?.full_name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{m.profiles?.email ?? m.invited_email}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{m.role}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}