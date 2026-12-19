import { Suspense } from "react";
import { JournalView } from "@/components/views/JournalView";

export default function JournalPage() {
  return (
    <Suspense fallback={<div className="empty">Yüklənir…</div>}>
      <JournalView />
    </Suspense>
  );
}
