import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start py-16">
      <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
        404 / NOT FOUND
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        This page could not be found
      </h1>
      <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
        The project, article, or route you requested may have moved or is not publicly available.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button href="/">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Home</span>
        </Button>
        <Button href="/work" variant="secondary">
          Explore Work
        </Button>
      </div>
    </div>
  );
}
