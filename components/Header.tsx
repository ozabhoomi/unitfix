"use client";

import { Suspense } from "react";
import Link from "next/link";
import NavBarLinks from "./NavBarLinks";

export default function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface">
      <nav className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-accent-deep"
        >
          UnitFix
        </Link>
        <Suspense fallback={null}>
          <NavBarLinks />
        </Suspense>
      </nav>
    </header>
  );
}
