"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ViewSwitcher() {
  const pathname = usePathname();
  const isSupervisor = pathname?.startsWith("/supervisor");

  return (
    <nav className="bg-slate-900 text-white px-4 py-2 text-xs flex items-center justify-center gap-3 border-b border-slate-800">
      <span className="text-slate-400 font-semibold hidden sm:inline">
        Workspace:
      </span>
      <Link
        href="/"
        className={`px-3 py-1 rounded-md font-bold transition ${
          !isSupervisor
            ? "bg-teal-600 text-white"
            : "bg-slate-800 text-slate-200 hover:bg-slate-700"
        }`}
      >
        LHW Field App (/)
      </Link>
      <Link
        href="/supervisor"
        className={`px-3 py-1 rounded-md font-bold transition ${
          isSupervisor
            ? "bg-teal-600 text-white"
            : "bg-slate-800 text-slate-200 hover:bg-slate-700"
        }`}
      >
        Supervisor Dashboard (/supervisor)
      </Link>
    </nav>
  );
}