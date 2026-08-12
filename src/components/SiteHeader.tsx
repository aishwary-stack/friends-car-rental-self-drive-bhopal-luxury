import { Link } from "@tanstack/react-router";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import avatar from "@/assets/avatar.png";
import logo from "@/assets/logo-friends-car.png";
import { categories } from "@/data/vehicles";
import { useTheme } from "@/hooks/useTheme";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const { theme, toggle } = useTheme();

  useEffect(() => {
    if (!accountOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [accountOpen]);

  return (
    <header className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border/70 px-5 py-4 sm:px-10 sm:py-6 md:grid-cols-[auto_1fr_auto]">
      <Link to="/" className="flex min-w-0 items-center gap-2">
        <img
          src={logo}
          alt="Friends Car logo"
          width={512}
          height={512}
          className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
        />
        <span className="truncate text-lg font-extrabold tracking-tight sm:text-xl">
          Friends Car
        </span>
      </Link>

      <nav className="hidden justify-center md:flex">
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 lg:gap-x-6">
          <li>
            <Link to="/" className="nav-link">
              Home
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.key}>
              <Link to="/category/$key" params={{ key: c.key }} className="nav-link">
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>


      <div className="flex shrink-0 items-center justify-end gap-2.5">
        <div className="relative" ref={accountRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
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
          </button>

          {accountOpen ? (
            <div className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-44 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
              <button
                type="button"
                onClick={toggle}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
              >
                {theme === "dark" ? (
                  <Sun size={16} strokeWidth={1.75} />
                ) : (
                  <Moon size={16} strokeWidth={1.75} />
                )}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
            </div>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="md:hidden"
        >
          {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </div>

      {open ? (
        <nav className="col-span-full border-t border-border/70 pt-3 md:hidden">
          <ul className="flex flex-col gap-3">
            <li>
              <Link to="/" className="nav-link" onClick={() => setOpen(false)}>
                Home
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.key}>
                <Link
                  to="/category/$key"
                  params={{ key: c.key }}
                  className="nav-link"
                  onClick={() => setOpen(false)}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
