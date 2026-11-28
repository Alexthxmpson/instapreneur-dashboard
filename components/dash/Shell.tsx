"use client";

// The app frame. Desktop: a grouped sidebar (Mac app style) and a glass top bar with where you are
// and whose account this is. Phone: the same top bar with the brand, the current section's pages
// as chips, and a tab bar at the bottom. The login screen lives outside this frame.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Lockup } from "./Brand";
import { Avatar } from "./Media";
import {
  IconBook,
  IconCalendar,
  IconChart,
  IconChat,
  IconCheckCircle,
  IconCompass,
  IconFlag,
  IconGear,
  IconGrid,
  IconHome,
  IconLayers,
  IconMoon,
  IconPeople,
  IconPerson,
  IconQuote,
  IconStory,
  IconSun,
  IconTarget,
  IconTools,
  IconWave,
} from "./icons";

type Icon = (p: { className?: string }) => React.ReactNode;
type Item = { href: string; label: string; icon: Icon };
type Group = { title: string; icon: Icon; items: Item[] };

const GROUPS: Group[] = [
  {
    title: "Numbers",
    icon: IconChart,
    items: [
      { href: "/", label: "Overview", icon: IconHome },
      { href: "/posts", label: "Posts", icon: IconGrid },
      { href: "/vrsa", label: "VRSA", icon: IconTarget },
      { href: "/audience", label: "Audience", icon: IconPeople },
      { href: "/weekly", label: "Weekly", icon: IconCalendar },
    ],
  },
  {
    title: "You",
    icon: IconPerson,
    items: [
      { href: "/start", label: "Start", icon: IconFlag },
      { href: "/strategy", label: "Strategy", icon: IconCompass },
      { href: "/coach", label: "Coach", icon: IconChat },
    ],
  },
  {
    title: "Tools",
    icon: IconTools,
    items: [
      { href: "/tools/niche", label: "Niche", icon: IconTarget },
      { href: "/tools/post-check", label: "Post check", icon: IconCheckCircle },
      { href: "/tools/hooks", label: "Hooks and captions", icon: IconQuote },
      { href: "/tools/stories", label: "Stories", icon: IconStory },
      { href: "/tools/voice", label: "Voice", icon: IconWave },
    ],
  },
  {
    title: "Learn",
    icon: IconBook,
    items: [
      { href: "/learn", label: "Curriculum", icon: IconBook },
      { href: "/skills", label: "Skills", icon: IconLayers },
    ],
  },
];

function active(path: string, href: string): boolean {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  function flip() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // private window or blocked storage: the choice lasts for this page only
    }
  }
  const label = `Switch to ${theme === "dark" ? "light" : "dark"} theme`;
  return (
    <button type="button" className={withLabel ? "side-link" : "icon-btn"} onClick={flip} aria-label={withLabel ? undefined : label} title={label}>
      {theme === "dark" ? <IconSun /> : <IconMoon />}
      {withLabel && <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}

type Account = { handle: string; avatar?: string; pulled: string } | null;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-28 06:43 UTC" -> "28 Nov, 06:43 UTC". Plain string work, so server and browser agree. */
function shortPulled(pulled: string): string {
  const m = pulled.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}, ${m[4]} UTC` : pulled;
}

export default function Shell({ demo, account, children }: { demo: boolean; account: Account; children: React.ReactNode }) {
  const path = usePathname() || "/";
  const onSettings = active(path, "/settings");
  const onSetup = active(path, "/setup");
  const group = GROUPS.find((g) => g.items.some((i) => active(path, i.href)));
  // Deepest match wins, so /learn/some-module still names its section.
  const page = group?.items.filter((i) => active(path, i.href)).sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main">
        <Link href="/" className="side-brand" aria-label="Instapreneur by Ainable, overview">
          <Lockup />
        </Link>
        <nav className="side-nav">
          {GROUPS.map((g) => (
            <div className="side-group" key={g.title}>
              <p className="side-label">{g.title}</p>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href} className="side-link" aria-current={active(path, i.href) ? "page" : undefined}>
                  <i.icon />
                  <span>{i.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <Link href="/settings" className="side-link" aria-current={onSettings ? "page" : undefined}>
            <IconGear />
            <span>Settings</span>
          </Link>
          <ThemeToggle withLabel />
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <Link href="/" className="side-brand topbar-brand" aria-label="Instapreneur by Ainable, overview">
            <Lockup />
          </Link>
          <nav className="crumbs" aria-label="You are here">
            <span>{onSettings || onSetup ? "Account" : group?.title ?? "Instapreneur"}</span>
            <span aria-hidden="true">/</span>
            <strong>{onSettings ? "Settings" : onSetup ? "Setup" : page?.label ?? "Overview"}</strong>
          </nav>
          <div className="topbar-actions">
            {account && (
              <span className="topbar-pulled" title={`Numbers pulled ${account.pulled}`}>
                <span className="live-dot" aria-hidden="true" />
                Updated {shortPulled(account.pulled)}
              </span>
            )}
            <span className="topbar-theme">
              <ThemeToggle />
            </span>
            {account && (
              <Link href="/settings" className="account-chip" aria-label={`@${account.handle}, settings`}>
                <Avatar src={account.avatar} name={account.handle} />
                <span>@{account.handle}</span>
              </Link>
            )}
          </div>
        </header>
        {group && group.items.length > 1 && (
          <nav className="subnav" aria-label={group.title}>
            {group.items.map((i) => (
              <Link key={i.href} href={i.href} className="nav-link" aria-current={active(path, i.href) ? "page" : undefined}>
                {i.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="content">
          {demo && <p className="demo-banner">Demo account with made-up numbers. Nothing here is a real person.</p>}
          <main id="main">{children}</main>
          <footer className="footer">
            <span>Suggestions, not promises. Make your own content.</span>
            <span className="footer-sign">let&apos;s grow together</span>
          </footer>
        </div>
      </div>

      <nav className="tabbar" aria-label="Sections">
        {GROUPS.map((g) => (
          <Link key={g.title} href={g.items[0].href} aria-current={group === g ? "true" : undefined}>
            <g.icon />
            {g.title}
          </Link>
        ))}
        <Link href="/settings" aria-current={onSettings ? "true" : undefined}>
          <IconGear />
          Settings
        </Link>
      </nav>
    </div>
  );
}
