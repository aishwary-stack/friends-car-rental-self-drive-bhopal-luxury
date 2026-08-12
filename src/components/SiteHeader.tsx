import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";

import avatar from "@/assets/avatar.png";
import { categories } from "@/data/vehicles";

export function SiteHeader() {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border/70 px-5 py-4 sm:px-10 sm:py-6 md:grid-cols-3">
      <Link to="/" className="min-w-0 truncate text-lg font-extrabold tracking-tight sm:text-xl">
        Friends Car
      </Link>

      <nav className="hidden justify-center md:flex">
        <ul className="flex items-center gap-6">
          <li>
            <Link to="/" className="nav-link">
              Home
            </Link>
          </li>
          {categories.slice(0, 3).map((c) => (
            <li key={c.key}>
              <Link to="/category/$key" params={{ key: c.key }} className="nav-link">
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex shrink-0 items-center justify-end gap-2.5">
        <img
          src={avatar}
          alt=""
          width={512}
          height={512}
          loading="lazy"
          className="h-7 w-7 rounded-full object-cover ring-1 ring-border"
        />
        <span className="hidden text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-foreground sm:inline">
          My Account
        </span>
        <button type="button" aria-label="Open menu" className="md:hidden">
          <Menu size={18} strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
