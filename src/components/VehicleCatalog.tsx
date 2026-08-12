import { useState } from "react";

import { VehicleRow } from "@/components/VehicleRow";
import {
  categoryOrder,
  featuredVehicles,
  vehiclesInCategory,
  type Vehicle,
} from "@/data/vehicles";

export function VehicleCatalog() {
  const [selected, setSelected] = useState<Vehicle | null>(null);

  return (
    <section className="border-t border-border/70 py-9 sm:py-12">
      <VehicleRow
        title="Featured"
        vehicles={featuredVehicles}
        selectedId={selected?.id ?? null}
        onSelect={setSelected}
      />

      {categoryOrder.map((key) => (
        <VehicleRow
          key={key}
          title={key}
          vehicles={vehiclesInCategory(key)}
          selectedId={selected?.id ?? null}
          onSelect={setSelected}
        />
      ))}
    </section>
  );
}
