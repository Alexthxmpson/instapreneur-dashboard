import Shell from "@/components/dash/Shell";
import { isDemo } from "@/lib/demo";
import { latestSnapshot } from "@/lib/snapshots";

// Everything behind the login shares one frame. The account in the top bar comes from the
// latest snapshot (cached), so it costs no Instagram call. The login page sits outside this group.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const latest = await latestSnapshot().catch(() => null);
  const snap = latest?.snap;
  const account = snap ? { handle: snap.profile.username, avatar: snap.profile.profile_picture_url, pulled: snap.pulled } : null;
  return (
    <Shell demo={isDemo()} account={account}>
      {children}
    </Shell>
  );
}
