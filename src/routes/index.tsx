import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { GitBranch, FlaskConical, Rocket, RotateCcw, ShieldCheck, BarChart3, Sparkles, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PromptCI — Version control & evaluations for AI prompts" },
      { name: "description", content: "Version, test, evaluate, deploy, and roll back LLM prompts. The Git workflow built for AI teams." },
      { property: "og:title", content: "PromptCI" },
      { property: "og:description", content: "Version control, evaluations, and safe deployments for LLM prompts." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: GitBranch, title: "Prompt versioning", body: "Every change is a version. Draft, test, approve, deploy, archive — with full history." },
  { icon: FlaskConical, title: "Real evaluations", body: "Run test suites through real LLMs and score on 6 quality metrics, automatically." },
  { icon: BarChart3, title: "Side-by-side compare", body: "See exactly how a new version performs against the version in production." },
  { icon: ShieldCheck, title: "Regression detection", body: "Block deployments that score below what's already live. Ship with confidence." },
  { icon: Rocket, title: "Multi-env deploys", body: "Promote to dev, staging, or production with a complete audit trail." },
  { icon: RotateCcw, title: "Instant rollback", body: "Restore any previous version in a single click. No incident required." },
];

function Landing() {
  return (
    <div className="dark min-h-screen bg-background text-foreground font-sans">
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div
              className="grid h-8 w-8 place-items-center rounded-lg text-primary-foreground"
              style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
            >
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              PromptCI
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link to="/auth" search={{ mode: "signup" }}>
              <Button size="sm" className="gap-1.5">Get started <ArrowRight className="h-3.5 w-3.5" /></Button>
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ background: "var(--gradient-hero)" }}
            aria-hidden
          />
          <div className="mx-auto max-w-6xl px-6 pt-28 pb-24 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              Now in private beta
            </div>
            <h1
              className="mx-auto mt-7 max-w-3xl text-balance text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Ship LLM prompts{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "var(--gradient-primary)" }}
              >
                with confidence.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-muted-foreground md:text-xl">
              PromptCI is the Git-like workflow for AI teams — version, evaluate, deploy, and roll back prompts without breaking production.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link to="/auth" search={{ mode: "signup" }}>
                <Button size="lg" className="gap-1.5" style={{ boxShadow: "var(--shadow-elegant)" }}>
                  Start free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/auth"><Button size="lg" variant="outline">Sign in</Button></Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">No credit card required · Free tier forever</p>
          </div>
        </section>

        {/* Features grid */}
        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div className="mb-12 text-center">
            <h2
              className="text-3xl font-semibold tracking-tight md:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Everything you need to operate prompts in production.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Treat prompts like code — with the safety net AI teams actually need.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="group relative overflow-hidden rounded-xl border border-border/60 bg-card/60 p-6 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div
                  className="absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-30"
                  style={{ background: "var(--gradient-primary)" }}
                  aria-hidden
                />
                <div
                  className="inline-grid h-10 w-10 place-items-center rounded-lg text-primary-foreground"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold" style={{ fontFamily: "var(--font-display)" }}>
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div
            className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 px-8 py-16 text-center backdrop-blur"
            style={{ boxShadow: "var(--shadow-elegant)" }}
          >
            <div
              className="pointer-events-none absolute inset-0 -z-10 opacity-60"
              style={{ background: "var(--gradient-hero)" }}
              aria-hidden
            />
            <h2
              className="mx-auto max-w-2xl text-balance text-3xl font-semibold tracking-tight md:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Stop guessing whether your prompt change broke production.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Get evaluation-driven prompt deployments in under five minutes.
            </p>
            <div className="mt-7 flex justify-center">
              <Link to="/auth" search={{ mode: "signup" }}>
                <Button size="lg" className="gap-1.5" style={{ boxShadow: "var(--shadow-glow)" }}>
                  Create your workspace <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} PromptCI</span>
          <span>Built for AI teams</span>
        </div>
      </footer>
    </div>
  );
}
