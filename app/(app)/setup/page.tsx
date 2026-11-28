import SetupWizard from "@/components/dash/SetupWizard";
import { PageHead } from "@/components/dash/ui";
import { isDemo } from "@/lib/demo";
import { getToken } from "@/lib/instagram";
import { latestSnapshot } from "@/lib/snapshots";

export const dynamic = "force-dynamic";

export default async function Setup() {
  const [rec, latest] = await Promise.all([getToken().catch(() => null), latestSnapshot()]);
  return (
    <section style={{ maxWidth: 640 }}>
      <PageHead
        title={
          <>
            Set up your <em>dashboard</em>
          </>
        }
        lead="Four steps, about five minutes. You can come back to any of them in Settings."
      />
      <SetupWizard hasToken={Boolean(rec)} hasSnapshot={Boolean(latest)} demo={isDemo()} />
    </section>
  );
}
