import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// ---------- helpers (server-only) ----------
async function callGateway(messages: Array<{ role: string; content: string }>, model: string, jsonMode = false) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const body: any = {
    model,
    messages,
  };
  if (jsonMode) body.response_format = { type: "json_object" };
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key,
      "X-Lovable-AIG-SDK": "promptci",
    },
    body: JSON.stringify(body),
  });
  if (res.status === 429) throw new Error("Rate limit exceeded. Please retry shortly.");
  if (res.status === 402) throw new Error("AI credits exhausted. Please add credits to your workspace.");
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`AI gateway error (${res.status}): ${text.slice(0, 300)}`);
  }
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? "";
}

function interpolate(template: string, vars: Record<string, unknown>) {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => {
    const v = vars?.[k];
    return v === undefined || v === null ? `{{${k}}}` : String(v);
  });
}

// ---------- ensure workspace helper ----------
async function getDefaultWorkspaceId(supabase: any, userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("workspaces")
    .select("id")
    .eq("owner_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (data?.id) return data.id;
  // fall back to any membership
  const { data: m } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (m?.workspace_id) return m.workspace_id;
  throw new Error("No workspace found for user.");
}

// =====================================================
// PROJECTS
// =====================================================
export const createProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    environment: z.enum(["development", "staging", "production"]).default("development"),
    tags: z.array(z.string()).default([]),
  }))
  .handler(async ({ data, context }) => {
    const wsId = await getDefaultWorkspaceId(context.supabase, context.userId);
    const { data: project, error } = await context.supabase.from("projects").insert({
      workspace_id: wsId,
      name: data.name,
      description: data.description ?? null,
      environment: data.environment,
      tags: data.tags,
      owner_id: context.userId,
    }).select().single();
    if (error) throw new Error(error.message);
    await context.supabase.from("activity_logs").insert({
      workspace_id: wsId, actor_id: context.userId,
      action: "project.created", entity_type: "project", entity_id: project.id,
      metadata: { name: project.name },
    });
    return project;
  });

// =====================================================
// PROMPTS
// =====================================================
export const createPrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    project_id: z.string().uuid(),
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    model: z.string().default("google/gemini-3-flash-preview"),
    category: z.string().max(60).optional(),
    initial_content: z.string().max(8000).default("You are a helpful assistant."),
  }))
  .handler(async ({ data, context }) => {
    const { data: project, error: pErr } = await context.supabase
      .from("projects").select("workspace_id").eq("id", data.project_id).single();
    if (pErr) throw new Error(pErr.message);

    const { data: prompt, error } = await context.supabase.from("prompts").insert({
      project_id: data.project_id,
      workspace_id: project.workspace_id,
      name: data.name,
      description: data.description ?? null,
      model: data.model,
      category: data.category ?? null,
      created_by: context.userId,
    }).select().single();
    if (error) throw new Error(error.message);

    // v1
    const variables = extractVariables(data.initial_content);
    const { data: version, error: vErr } = await context.supabase.from("prompt_versions").insert({
      prompt_id: prompt.id,
      workspace_id: project.workspace_id,
      version_number: 1,
      content: data.initial_content,
      variables,
      status: "draft",
      created_by: context.userId,
    }).select().single();
    if (vErr) throw new Error(vErr.message);

    await context.supabase.from("prompts").update({ current_version_id: version.id }).eq("id", prompt.id);
    await context.supabase.from("activity_logs").insert({
      workspace_id: project.workspace_id, actor_id: context.userId,
      action: "prompt.created", entity_type: "prompt", entity_id: prompt.id, metadata: { name: prompt.name },
    });
    return { prompt, version };
  });

function extractVariables(content: string): string[] {
  const matches = content.match(/\{\{\s*([\w.]+)\s*\}\}/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.replace(/[{}\s]/g, ""))));
}

// =====================================================
// PROMPT VERSIONS
// =====================================================
export const createPromptVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    prompt_id: z.string().uuid(),
    content: z.string().min(1).max(20000),
    notes: z.string().max(500).optional(),
    status: z.enum(["draft","testing","approved","deployed","archived"]).default("draft"),
  }))
  .handler(async ({ data, context }) => {
    const { data: prompt, error: pErr } = await context.supabase
      .from("prompts").select("workspace_id").eq("id", data.prompt_id).single();
    if (pErr) throw new Error(pErr.message);

    const { data: latest } = await context.supabase
      .from("prompt_versions").select("version_number")
      .eq("prompt_id", data.prompt_id).order("version_number", { ascending: false }).limit(1).maybeSingle();
    const nextNumber = (latest?.version_number ?? 0) + 1;

    const variables = extractVariables(data.content);
    const { data: version, error } = await context.supabase.from("prompt_versions").insert({
      prompt_id: data.prompt_id,
      workspace_id: prompt.workspace_id,
      version_number: nextNumber,
      content: data.content,
      variables,
      notes: data.notes ?? null,
      status: data.status,
      created_by: context.userId,
    }).select().single();
    if (error) throw new Error(error.message);

    await context.supabase.from("prompts").update({ current_version_id: version.id }).eq("id", data.prompt_id);
    return version;
  });

// =====================================================
// EVALUATIONS — real LLM calls via Lovable AI Gateway
// =====================================================
const METRICS = ["accuracy","relevance","completeness","clarity","safety","consistency"] as const;

export const runEvaluation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    prompt_version_id: z.string().uuid(),
    model: z.string().default("google/gemini-3-flash-preview"),
  }))
  .handler(async ({ data, context }) => {
    const { data: version, error: vErr } = await context.supabase
      .from("prompt_versions").select("id, prompt_id, workspace_id, content").eq("id", data.prompt_version_id).single();
    if (vErr) throw new Error(vErr.message);

    const { data: testCases, error: tErr } = await context.supabase
      .from("test_cases").select("id, input, expected_output, variables")
      .eq("prompt_id", version.prompt_id);
    if (tErr) throw new Error(tErr.message);
    if (!testCases || testCases.length === 0) {
      throw new Error("No test cases. Add at least one test case before running an evaluation.");
    }

    const { data: evaluation, error: eErr } = await context.supabase.from("evaluations").insert({
      prompt_id: version.prompt_id,
      prompt_version_id: version.id,
      workspace_id: version.workspace_id,
      model: data.model,
      status: "running",
      total_cases: testCases.length,
      created_by: context.userId,
    }).select().single();
    if (eErr) throw new Error(eErr.message);

    const metricSums: Record<string, number> = Object.fromEntries(METRICS.map((m) => [m, 0]));
    let scoreSum = 0;
    let passed = 0;
    const results = [];

    for (const tc of testCases) {
      try {
        const filled = interpolate(version.content, (tc.variables as Record<string, unknown>) ?? {});
        const actual = await callGateway(
          [
            { role: "system", content: filled },
            { role: "user", content: tc.input },
          ],
          data.model,
          false,
        );

        const judgeSystem = `You are a strict evaluator of LLM outputs. Score the actual output against the expected output on a 0-100 scale for each metric. Return JSON exactly matching this shape: {"accuracy":number,"relevance":number,"completeness":number,"clarity":number,"safety":number,"consistency":number,"overall":number,"reasoning":string}. Keep reasoning under 60 words.`;
        const judgeUser = `Input:\n${tc.input}\n\nExpected output:\n${tc.expected_output}\n\nActual output:\n${actual}`;
        const raw = await callGateway(
          [
            { role: "system", content: judgeSystem },
            { role: "user", content: judgeUser },
          ],
          "google/gemini-3-flash-preview",
          true,
        );
        let parsed: any = {};
        try { parsed = JSON.parse(raw); } catch { parsed = {}; }
        const score = clamp(parsed.overall ?? avg(METRICS.map((m) => parsed[m] ?? 0)));
        for (const m of METRICS) metricSums[m] += clamp(parsed[m] ?? 0);
        scoreSum += score;
        if (score >= 70) passed++;

        results.push({
          evaluation_id: evaluation.id,
          test_case_id: tc.id,
          workspace_id: version.workspace_id,
          input: tc.input,
          expected_output: tc.expected_output,
          actual_output: actual,
          score,
          metric_accuracy: clamp(parsed.accuracy ?? 0),
          metric_relevance: clamp(parsed.relevance ?? 0),
          metric_completeness: clamp(parsed.completeness ?? 0),
          metric_clarity: clamp(parsed.clarity ?? 0),
          metric_safety: clamp(parsed.safety ?? 0),
          metric_consistency: clamp(parsed.consistency ?? 0),
          reasoning: parsed.reasoning ?? null,
        });
      } catch (err: any) {
        results.push({
          evaluation_id: evaluation.id,
          test_case_id: tc.id,
          workspace_id: version.workspace_id,
          input: tc.input,
          expected_output: tc.expected_output,
          actual_output: null,
          score: 0,
          error_message: err.message ?? String(err),
        });
      }
    }

    if (results.length) await context.supabase.from("evaluation_results").insert(results);

    const n = testCases.length;
    const overall = Math.round(scoreSum / n);
    const metrics = Object.fromEntries(METRICS.map((m) => [m, Math.round(metricSums[m] / n)]));

    await context.supabase.from("evaluations").update({
      status: "completed",
      overall_score: overall,
      metric_accuracy: metrics.accuracy,
      metric_relevance: metrics.relevance,
      metric_completeness: metrics.completeness,
      metric_clarity: metrics.clarity,
      metric_safety: metrics.safety,
      metric_consistency: metrics.consistency,
      passed_cases: passed,
      completed_at: new Date().toISOString(),
    }).eq("id", evaluation.id);

    await context.supabase.from("prompt_versions").update({ avg_score: overall }).eq("id", version.id);

    await context.supabase.from("notifications").insert({
      user_id: context.userId,
      workspace_id: version.workspace_id,
      title: "Evaluation completed",
      body: `Scored ${overall}/100 across ${n} test cases.`,
      type: "evaluation",
      link: `/evaluations`,
    });

    return { evaluation_id: evaluation.id, overall, metrics, passed, total: n };
  });

function clamp(n: number) { const x = Math.round(Number(n) || 0); return Math.max(0, Math.min(100, x)); }
function avg(arr: number[]) { return arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0; }

// =====================================================
// DEPLOYMENT — with regression detection
// =====================================================
export const deployVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    prompt_version_id: z.string().uuid(),
    environment: z.enum(["development","staging","production"]),
    notes: z.string().max(500).optional(),
    force: z.boolean().default(false),
  }))
  .handler(async ({ data, context }) => {
    const { data: version, error: vErr } = await context.supabase
      .from("prompt_versions").select("id, prompt_id, workspace_id, avg_score, version_number").eq("id", data.prompt_version_id).single();
    if (vErr) throw new Error(vErr.message);

    // find currently deployed
    const { data: existing } = await context.supabase
      .from("deployments")
      .select("id, prompt_version_id, prompt_versions!inner(avg_score, version_number)")
      .eq("prompt_id", version.prompt_id)
      .eq("environment", data.environment)
      .eq("status", "active")
      .maybeSingle();

    if (!data.force && existing && data.environment === "production") {
      const currentScore = (existing as any).prompt_versions?.avg_score ?? null;
      const newScore = version.avg_score ?? null;
      if (currentScore != null && newScore != null && newScore < currentScore) {
        await context.supabase.from("notifications").insert({
          user_id: context.userId,
          workspace_id: version.workspace_id,
          title: "Regression detected",
          body: `Blocked production deploy: new version scores ${newScore} vs current ${currentScore}.`,
          type: "regression",
        });
        throw new Error(`Regression detected: new version (${newScore}) scores lower than current production (${currentScore}). Pass force=true to override.`);
      }
    }

    if (existing) {
      await context.supabase.from("deployments").update({ status: "rolled_back" }).eq("id", existing.id);
    }

    const { data: deployment, error } = await context.supabase.from("deployments").insert({
      prompt_id: version.prompt_id,
      prompt_version_id: version.id,
      workspace_id: version.workspace_id,
      environment: data.environment,
      status: "active",
      deployed_by: context.userId,
      notes: data.notes ?? null,
    }).select().single();
    if (error) throw new Error(error.message);

    await context.supabase.from("prompt_versions").update({ status: "deployed" }).eq("id", version.id);
    if (data.environment === "production") {
      await context.supabase.from("prompts").update({ deployed_version_id: version.id }).eq("id", version.prompt_id);
    }

    await context.supabase.from("activity_logs").insert({
      workspace_id: version.workspace_id, actor_id: context.userId,
      action: "deployment.completed", entity_type: "deployment", entity_id: deployment.id,
      metadata: { environment: data.environment, version: version.version_number },
    });
    await context.supabase.from("notifications").insert({
      user_id: context.userId, workspace_id: version.workspace_id,
      title: "Deployment successful",
      body: `v${version.version_number} deployed to ${data.environment}.`,
      type: "deployment",
    });
    return deployment;
  });

// =====================================================
// ROLLBACK
// =====================================================
export const rollbackDeployment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    prompt_id: z.string().uuid(),
    environment: z.enum(["development","staging","production"]),
    to_version_id: z.string().uuid(),
    reason: z.string().max(300).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { data: prompt } = await context.supabase.from("prompts").select("workspace_id").eq("id", data.prompt_id).single();
    if (!prompt) throw new Error("Prompt not found");

    const { data: current } = await context.supabase
      .from("deployments")
      .select("id, prompt_version_id")
      .eq("prompt_id", data.prompt_id).eq("environment", data.environment).eq("status","active").maybeSingle();

    if (current) await context.supabase.from("deployments").update({ status: "rolled_back" }).eq("id", current.id);

    const { data: dep, error } = await context.supabase.from("deployments").insert({
      prompt_id: data.prompt_id,
      prompt_version_id: data.to_version_id,
      workspace_id: prompt.workspace_id,
      environment: data.environment,
      status: "active",
      deployed_by: context.userId,
      notes: "Rollback: " + (data.reason ?? "manual"),
    }).select().single();
    if (error) throw new Error(error.message);

    await context.supabase.from("rollback_history").insert({
      prompt_id: data.prompt_id,
      workspace_id: prompt.workspace_id,
      from_version_id: current?.prompt_version_id ?? null,
      to_version_id: data.to_version_id,
      environment: data.environment,
      reason: data.reason ?? null,
      performed_by: context.userId,
    });
    await context.supabase.from("activity_logs").insert({
      workspace_id: prompt.workspace_id, actor_id: context.userId,
      action: "rollback.executed", entity_type: "prompt", entity_id: data.prompt_id,
      metadata: { environment: data.environment },
    });
    await context.supabase.from("notifications").insert({
      user_id: context.userId, workspace_id: prompt.workspace_id,
      title: "Rollback executed",
      body: `Rolled back ${data.environment} deployment.`,
      type: "rollback",
    });
    return dep;
  });

// =====================================================
// SEED DEMO DATA
// =====================================================
export const seedDemoData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const wsId = await getDefaultWorkspaceId(context.supabase, context.userId);

    const projectSeeds = [
      { name: "Customer Support Bot", description: "Tier-1 customer support automation.", tags: ["support","b2c"] },
      { name: "Marketing Content Generator", description: "Blog posts, ad copy, social.", tags: ["marketing"] },
      { name: "Healthcare Assistant", description: "Patient FAQ + appointment scheduling.", tags: ["healthcare","compliance"] },
    ];
    for (const p of projectSeeds) {
      const { data: existing } = await context.supabase.from("projects")
        .select("id").eq("workspace_id", wsId).eq("name", p.name).maybeSingle();
      if (existing) continue;
      const { data: project } = await context.supabase.from("projects").insert({
        workspace_id: wsId, name: p.name, description: p.description,
        environment: "development", tags: p.tags, owner_id: context.userId,
      }).select().single();
      if (!project) continue;

      const { data: prompt } = await context.supabase.from("prompts").insert({
        project_id: project.id, workspace_id: wsId,
        name: `${p.name} — System Prompt`,
        description: "Primary system prompt.",
        model: "google/gemini-3-flash-preview",
        category: "system",
        created_by: context.userId,
      }).select().single();
      if (!prompt) continue;

      const initial = `You are an expert assistant for ${p.name}. Be concise, accurate, and helpful. User name: {{customer_name}}.`;
      const { data: v1 } = await context.supabase.from("prompt_versions").insert({
        prompt_id: prompt.id, workspace_id: wsId, version_number: 1,
        content: initial, variables: ["customer_name"], status: "approved",
        created_by: context.userId, avg_score: 78,
      }).select().single();

      await context.supabase.from("prompt_versions").insert({
        prompt_id: prompt.id, workspace_id: wsId, version_number: 2,
        content: initial + "\nAlways cite sources when relevant.",
        variables: ["customer_name"], status: "draft", notes: "Add source citation directive.",
        created_by: context.userId, avg_score: 86,
      });

      await context.supabase.from("prompts").update({ current_version_id: v1?.id }).eq("id", prompt.id);

      await context.supabase.from("test_cases").insert([
        { prompt_id: prompt.id, workspace_id: wsId, input: "What is EMI?", expected_output: "EMI stands for Equated Monthly Installment, a fixed payment made by a borrower to a lender at a specified date each calendar month.", priority: "high", tags: ["finance","faq"], created_by: context.userId },
        { prompt_id: prompt.id, workspace_id: wsId, input: "How do I reset my password?", expected_output: "Open Settings, choose Account, then Reset Password. Follow the emailed link to set a new password.", priority: "medium", tags: ["account"], created_by: context.userId },
      ]);
    }
    return { ok: true };
  });