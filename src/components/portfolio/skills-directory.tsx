"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { GroupedSkillSection } from "@/lib/skill-groups";

export function SkillsDirectory({
  groups,
}: {
  groups: GroupedSkillSection[];
}) {
  const [selectedGroup, setSelectedGroup] = useState("all");

  const tabs = useMemo(() => {
    const total = groups.reduce((acc, g) => acc + g.items.length, 0);
    return [
      { value: "all", label: "All Categories", count: total },
      ...groups.map((g) => ({
        value: g.key,
        label: g.label,
        count: g.items.length,
      })),
    ];
  }, [groups]);

  const filtered = useMemo(() => {
    if (selectedGroup === "all") return groups;
    return groups.filter((g) => g.key === selectedGroup);
  }, [groups, selectedGroup]);

  if (groups.length === 0) {
    return (
      <EmptyState
        title="No skills published yet"
        description="Published technical skills grouped by category will appear here."
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      <SegmentedTabs
        ariaLabel="Filter skills by category"
        selected={selectedGroup}
        onSelect={setSelectedGroup}
        options={tabs}
      />

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {filtered.map((group) => (
          <section
            key={group.key}
            className="card-surface min-w-0 space-y-3 rounded-[var(--radius-card)] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{group.label}</h2>
              <span className="rounded-[var(--radius-chip)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums">
                {group.items.length}
              </span>
            </div>
            <ul className="flex flex-wrap gap-2">
              {group.items.map((skill) => (
                <li
                  key={skill.id}
                  className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
