"use client";

import { useState } from "react";
import { EnquiryForm, type EnquiryFormType } from "@/components/ui/enquiry-form";
import { FilterPills } from "@/components/ui/filter-pills";

const TAB_OPTIONS = [
  { value: "general", label: "General Contact" },
  { value: "mentorship", label: "Personal Mentorship" },
  { value: "organization", label: "Organizational Engagement" },
];

const TAB_DESCRIPTIONS: Record<EnquiryFormType, string> = {
  general: "Reach out about engineering roles, collaborations, speaking, or general questions.",
  mentorship:
    "Apply for 1-on-1 personal mentorship (₦100,000 per person, weekly live sessions, private group after payment confirmation).",
  organization:
    "Enquire for schools, companies, or teams regarding staff training, AI implementation, or software development.",
};

export function ContactTabs({ initialTab = "general" }: { initialTab?: EnquiryFormType }) {
  const [activeTab, setActiveTab] = useState<EnquiryFormType>(initialTab);

  return (
    <div className="space-y-6">
      <FilterPills
        options={TAB_OPTIONS}
        selected={activeTab}
        onSelect={(value) => setActiveTab(value as EnquiryFormType)}
        ariaLabel="Choose enquiry type"
      />

      <div className="max-w-2xl rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <p className="mb-5 text-sm leading-6 text-[var(--text-secondary)]">
          {TAB_DESCRIPTIONS[activeTab]}
        </p>
        <EnquiryForm
          key={activeTab}
          type={activeTab}
          submitLabel={
            activeTab === "mentorship"
              ? "Submit mentorship enquiry"
              : activeTab === "organization"
                ? "Submit organizational enquiry"
                : "Send message"
          }
        />
      </div>
    </div>
  );
}
