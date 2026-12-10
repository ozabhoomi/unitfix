"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/properties", label: "Properties" },
  { href: "/requests", label: "Requests" },
];

export default function NavBarLinks() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1 text-sm font-medium">
      {links.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href || pathname.startsWith(link.href + "/");
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={
                "rounded-full px-3 py-1.5 transition-colors " +
                (active
                  ? "bg-accent-soft text-accent-deep"
                  : "text-muted hover:bg-canvas hover:text-ink")
              }
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
