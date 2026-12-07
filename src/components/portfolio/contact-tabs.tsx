"use client";

import { useState } from "react";
import { EnquiryForm, type EnquiryFormType } from "@/components/ui/enquiry-form";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";

const TAB_OPTIONS = [
  { value: "general", label: "General Contact" },
  { value: "mentorship", label: "1-on-1 Training" },
  { value: "organization", label: "Organizational Engagement" },
];

const TAB_DESCRIPTIONS: Record<EnquiryFormType, string> = {
  general: "Reach out about engineering roles, collaborations, speaking, or general questions.",
  mentorship:
    "Apply for result-based 1-on-1 personal training (₦100,000 per person, weekly live sessions aligned to your learning target).",
  organization:
    "Enquire for schools, companies, or teams regarding staff training, AI implementation, or software development.",
};

export function ContactTabs({
  initialTab = "general",
  mentorshipFeeNgn = "₦100,000",
}: {
  initialTab?: EnquiryFormType;
  mentorshipFeeNgn?: string;
}) {
  const [activeTab, setActiveTab] = useState<EnquiryFormType>(initialTab);
  const tabDescription =
    activeTab === "mentorship"
      ? `Apply for result-based 1-on-1 personal training (${mentorshipFeeNgn} per person, weekly live sessions aligned to your learning target).`
      : TAB_DESCRIPTIONS[activeTab];

  return (
    <div className="min-w-0 space-y-6">
      <SegmentedTabs
        options={TAB_OPTIONS}
        selected={activeTab}
        onSelect={(value) => setActiveTab(value as EnquiryFormType)}
        ariaLabel="Choose enquiry type"
      />

      <div className="card-surface max-w-2xl rounded-[var(--radius-card)] p-6">
        <p className="mb-5 text-sm leading-6 text-[var(--text-secondary)]">
          {tabDescription}
        </p>
        <EnquiryForm
          key={activeTab}
          type={activeTab}
          submitLabel={
            activeTab === "mentorship"
              ? "Submit training enquiry"
              : activeTab === "organization"
                ? "Submit organizational enquiry"
                : "Send message"
          }
        />
      </div>
    </div>
  );
}
