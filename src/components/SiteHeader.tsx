import { Link } from "@tanstack/react-router";
import { Menu, X, User, Upload, LogOut } from "lucide-react";
import { useRef, useState } from "react";

import logo from "@/assets/logo-friends-car.png";
import { categories } from "@/data/vehicles";
import { LoginDialog } from "@/components/LoginDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocalUser, signOutLocal } from "@/lib/auth-store";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [docs, setDocs] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const user = useLocalUser();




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
