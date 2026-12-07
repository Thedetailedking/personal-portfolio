import type { Metadata } from "next";
import { ContactTabs } from "@/components/portfolio/contact-tabs";
import type { EnquiryFormType } from "@/components/ui/enquiry-form";
import { getPublicSiteProfile } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Augustine Ezekiel for engineering roles, 1-on-1 personal training, or organizational AI engagements.",
};

interface ContactPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const [{ tab }, profile] = await Promise.all([searchParams, getPublicSiteProfile()]);
  const initialTab: EnquiryFormType =
    tab === "training" || tab === "mentorship"
      ? "mentorship"
      : tab === "organization" || tab === "general"
        ? tab
        : "general";

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          05 / CONTACT
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Start a Conversation
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Select the form that matches your enquiry so I have the right context to respond quickly.
        </p>
      </header>

      <ContactTabs initialTab={initialTab} mentorshipFeeNgn={profile.mentorshipFeeNgn} />
    </div>
  );
}
