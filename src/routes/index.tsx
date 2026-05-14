import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Building2, ShieldCheck, FileSignature, QrCode } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && user) navigate({ to: "/dashboard" });
  }, [ready, user, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-base font-semibold">ACPS</div>
              <div className="text-xs text-muted-foreground">Construction Permits</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/verify/$permitNumber" params={{ permitNumber: "" }} className="hidden sm:block">
              <Button variant="ghost" size="sm">Verify a permit</Button>
            </Link>
            <Link to="/login"><Button variant="outline" size="sm">Sign in</Button></Link>
            <Link to="/register"><Button size="sm">Get started</Button></Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-block rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              Ministry of Urban Development &amp; Construction
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Apply for a construction permit, fully online.
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted-foreground">
              ACPS digitises every step from application and fee payment to technical
              review, senior approval, and verifiable digital permits with QR codes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register"><Button size="lg">Start an application</Button></Link>
              <Link to="/login"><Button size="lg" variant="outline">Officer sign in</Button></Link>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: FileSignature, title: "Submit online", body: "Multi-step form with auto fee calculation." },
                { icon: ShieldCheck, title: "Reviewed by officers", body: "Track every comment and revision." },
                { icon: Building2, title: "Issued permit", body: "Signed PDF delivered to your inbox." },
                { icon: QrCode, title: "Public verification", body: "Anyone can verify validity by QR." },
              ].map((f) => (
                <div key={f.title} className="rounded-lg border bg-background p-4">
                  <f.icon className="h-5 w-5 text-primary" />
                  <div className="mt-2 font-display text-sm font-semibold">{f.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{f.body}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-6 py-6 text-xs text-muted-foreground">
          ACPS prototype &middot; Addis Ababa subcity operations
        </div>
      </footer>
    </div>
  );
}
