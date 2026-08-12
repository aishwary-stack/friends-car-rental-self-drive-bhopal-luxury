import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { formatPrice, vehicleSpec, type Vehicle } from "@/data/vehicles";

type Props = {
  title: string;
  vehicles: Vehicle[];
  selectedId?: string | null;
  onSelect?: (v: Vehicle) => void;
};

export function VehicleRow({ title, vehicles, selectedId, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const scrollBy = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: "smooth" });
  };

  // pointer drag-to-scroll
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false });

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    drag.current = { active: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 4) drag.current.moved = true;
    el.scrollLeft = drag.current.startScroll - dx;
  };
  const endDrag = () => {
    drag.current.active = false;
  };

  return (
    <section className="mt-9 first:mt-0">
      <div className="mb-3 flex items-center justify-between gap-3 px-5 sm:px-10">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-foreground">
          {title}
        </h2>
        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            aria-label={`Scroll ${title} left`}
            onClick={() => scrollBy(-1)}
            disabled={atStart}
            className="row-arrow"
          >
            <ChevronLeft size={16} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label={`Scroll ${title} right`}
            onClick={() => scrollBy(1)}
            disabled={atEnd}
            className="row-arrow"
          >
            <ChevronRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div
        ref={ref}
        onScroll={update}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        className="scroll-row flex gap-4 overflow-x-auto scroll-smooth px-5 pb-2 sm:px-10"
      >
        {vehicles.map((v) => (
          <button
            key={`${title}-${v.id}`}
            type="button"
            onClick={() => {
              if (drag.current.moved) return;
              onSelect?.(v);
            }}
            aria-pressed={selectedId === v.id}
            className={`vehicle-card ${selectedId === v.id ? "is-active" : ""}`}
          >
            <img
              src={v.image}
              alt={`${v.name} ${v.fuel} ${v.transmission} rental car`}
              width={768}
              height={512}
              loading="lazy"
              draggable={false}
              className="h-[104px] w-full rounded-[calc(var(--radius)-2px)] object-cover sm:h-[118px]"
            />
            <div className="mt-3 text-left">
              <p className="truncate text-sm font-bold tracking-tight text-foreground">{v.name}</p>
              <p className="mt-0.5 truncate text-[0.62rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                {vehicleSpec(v)}
              </p>
              {v.note ? (
                <p className="mt-0.5 truncate text-[0.62rem] text-muted-foreground">{v.note}</p>
              ) : null}
              <p className="mt-2 text-sm font-bold tracking-tight text-foreground">
                {formatPrice(v.price)}
                <span className="ml-1 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  / day
                </span>
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
