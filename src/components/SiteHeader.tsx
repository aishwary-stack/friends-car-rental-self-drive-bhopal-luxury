import { Link } from "@tanstack/react-router";
import { Menu, X, User, Upload, LogOut, ClipboardList, ShieldCheck, CalendarCheck } from "lucide-react";
import { useState } from "react";

import logo from "@/assets/logo-friends-car.png";
import { categories } from "@/data/vehicles";
import { LoginDialog } from "@/components/LoginDialog";
import { DocumentsDialog } from "@/components/DocumentsDialog";
import { BookingsDialog } from "@/components/BookingsDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocalUser, signOutLocal } from "@/lib/auth-store";
import { isAdminPhone } from "@/lib/admin-phones";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [bookingsOpen, setBookingsOpen] = useState(false);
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
        {user ? (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-left"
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
                onClick={signOutLocal}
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
            className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em]"
          >
            <User size={16} strokeWidth={1.75} />
            Login
          </button>
        )}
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

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
      <DocumentsDialog open={docsOpen} onOpenChange={setDocsOpen} />
      <DocumentsDialog open={statusOpen} onOpenChange={setStatusOpen} mode="status" />
      <BookingsDialog open={bookingsOpen} onOpenChange={setBookingsOpen} phone={user?.phone ?? ""} />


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
