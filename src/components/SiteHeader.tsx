import { Link } from "@tanstack/react-router";
import {
  Menu,
  X,
  User,
  Upload,
  LogOut,
  ClipboardList,
  ShieldCheck,
  CalendarCheck,
  MapPin,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";

import logo from "@/assets/logo-friends-car.png";
import { categories } from "@/data/vehicles";
import { LoginDialog } from "@/components/LoginDialog";
import { DocumentsDialog } from "@/components/DocumentsDialog";
import { BookingsDialog } from "@/components/BookingsDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocalUser, signOutLocal } from "@/lib/auth-store";
import { signOutSession } from "@/lib/otp.functions";
import { isAdminPhone } from "@/lib/admin-phones";
import { CITIES, setCity, useCity, type City } from "@/lib/city-store";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const user = useLocalUser();
  const city = useCity();
  const [cityOpen, setCityOpen] = useState(false);

  function pickCity(next: City) {
    setCity(next);
    setCityOpen(false);
  }

  return (
    <header className="relative grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border/70 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-10 sm:py-6 sm:pb-6 md:grid-cols-[auto_1fr_auto]">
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
        <Popover open={cityOpen} onOpenChange={setCityOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`City: ${city}. Change city`}
              aria-expanded={cityOpen}
              className="flex min-h-10 items-center gap-1 rounded-full border border-border px-2 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.1em] sm:gap-1.5 sm:px-2.5 sm:text-[0.65rem] sm:tracking-[0.14em]"
            >
              <MapPin size={14} strokeWidth={1.75} />
              <span>{city}</span>
              <ChevronDown size={12} strokeWidth={1.75} className="text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-44 p-2">
            <p className="px-2 pb-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Select city
            </p>
            <div className="flex flex-col gap-1">
              {CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickCity(c)}
                  className={`flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs font-semibold ${
                    c === city ? "border-foreground/40 bg-accent" : "border-border hover:bg-accent"
                  }`}
                >
                  <MapPin size={13} strokeWidth={1.75} />
                  {c}
                  {c === city ? (
                    <span className="ml-auto text-[0.58rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Active
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        {user ? (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex min-h-10 items-center gap-2 rounded-full border border-border px-2.5 py-1.5 text-left sm:px-3"
              >
                <User size={16} strokeWidth={1.75} />
                <span className="hidden min-w-0 flex-col leading-tight sm:flex">
                  <span className="truncate text-xs font-semibold">{user.name}</span>
                  <span className="truncate text-[0.6rem] text-muted-foreground">{user.phone}</span>
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-3">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.phone}</p>
              <button
                type="button"
                onClick={() => setDocsOpen(true)}
                className="mt-3 flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
              >
                <Upload size={14} strokeWidth={1.75} />
                Upload documents
              </button>
              <button
                type="button"
                onClick={() => setStatusOpen(true)}
                className="mt-2 flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
              >
                <ClipboardList size={14} strokeWidth={1.75} />
                See status
              </button>
              <button
                type="button"
                onClick={() => setBookingsOpen(true)}
                className="mt-2 flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
              >
                <CalendarCheck size={14} strokeWidth={1.75} />
                My bookings
              </button>
              {isAdminPhone(user.phone) ? (
                <Link
                  to="/admin"
                  className="mt-2 flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
                >
                  <ShieldCheck size={14} strokeWidth={1.75} />
                  Admin
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  void signOutSession().catch(() => undefined);
                  signOutLocal();
                }}
                className="mt-2 flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <LogOut size={14} strokeWidth={1.75} />
                Sign out
              </button>
            </PopoverContent>
          </Popover>
        ) : (
          <button
            type="button"
            onClick={() => setLoginOpen(true)}
            className="flex min-h-10 items-center gap-2 rounded-full border border-border px-2.5 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] sm:px-3 sm:tracking-[0.14em]"
          >
            <User size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">Login</span>
          </button>
        )}
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="grid min-h-10 min-w-10 place-items-center rounded-full border border-transparent md:hidden"
        >
          {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </div>

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
      <DocumentsDialog open={docsOpen} onOpenChange={setDocsOpen} />
      <DocumentsDialog open={statusOpen} onOpenChange={setStatusOpen} mode="status" />
      <BookingsDialog
        open={bookingsOpen}
        onOpenChange={setBookingsOpen}
        phone={user?.phone ?? ""}
      />

      {open ? (
        <nav className="col-span-full border-t border-border/70 pt-3 md:hidden">
          <ul className="flex flex-col gap-1.5 pb-1">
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
