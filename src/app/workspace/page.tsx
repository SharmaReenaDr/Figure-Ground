"use client";

import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { WorkspaceContent } from "@/components/WorkspaceContent";

export default function WorkspacePage() {
  return (
    <AppShell>
      <div className="flex-1 p-6">
        <Suspense fallback={<div className="max-w-2xl mx-auto p-8 text-neutral-500">Loading…</div>}>
          <WorkspaceContent />
        </Suspense>
      </div>
    </AppShell>
  );
}
