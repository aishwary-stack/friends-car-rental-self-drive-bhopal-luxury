import tharRoxx from "@/assets/cars/thar-roxx.jpg";
import scorpioS11 from "@/assets/cars/scorpio-s11.jpg";
import dzire from "@/assets/cars/dzire.jpg";
import tiago from "@/assets/cars/tiago.jpg";
import audiA3 from "@/assets/cars/audi-a3.jpg";
import creta from "@/assets/cars/creta.jpg";
import venue from "@/assets/cars/venue.jpg";
import endeavour from "@/assets/cars/endeavour.jpg";
import baleno from "@/assets/cars/baleno.jpg";
import vernaSx from "@/assets/cars/verna-sx.jpg";
import kushaq from "@/assets/cars/kushaq.jpg";
import ciaz from "@/assets/cars/ciaz.jpg";
import punch from "@/assets/cars/punch.jpg";
import xuv700 from "@/assets/cars/xuv700.jpg";
import verna2025 from "@/assets/cars/verna-2025.jpg";
import tharRwd from "@/assets/cars/thar-rwd.jpg";

export type Fuel = "Petrol" | "Diesel" | "CNG";
export type Transmission = "Manual" | "Automatic";

export type Vehicle = {
  id: string;
  name: string;
  note?: string;
  year?: string;
  fuel: Fuel;
  transmission: Transmission;
  sunroof?: boolean;
  price: number;
  image: string;
};

export const vehicles: Vehicle[] = [
  {
    id: "thar-roxx",
    name: "Thar Roxx",
    note: "New Thar Roxx with sunroof",
    fuel: "Diesel",
    transmission: "Manual",
    sunroof: true,
    price: 5500,
    image: tharRoxx,
  },
  {
    id: "scorpio-s11",
    name: "Scorpio S11",
    fuel: "Diesel",
    transmission: "Manual",
    price: 4000,
    image: scorpioS11,
  },
  {
    id: "dzire",
    name: "Dzire",
    year: "2025",
    fuel: "CNG",
    transmission: "Manual",
    price: 2200,
    image: dzire,
  },
  {
    id: "tiago",
    name: "Tiago",
    year: "2024",
    fuel: "Petrol",
    transmission: "Manual",
    price: 1500,
    image: tiago,
  },
  {
    id: "audi-a3",
    name: "Audi A3",
    fuel: "Diesel",
    transmission: "Automatic",
    price: 6000,
    image: audiA3,
  },
  {
    id: "creta",
    name: "Creta Facelift",
    year: "2024",
    fuel: "Petrol",
    transmission: "Manual",
    price: 3000,
    image: creta,
  },
  {
    id: "venue-sx",
    name: "Venue SX",
    year: "2024",
    fuel: "Petrol",
    transmission: "Manual",
    price: 2180,
    image: venue,
  },
  {
    id: "endeavour",
    name: "Endeavour",
    year: "2018",
    fuel: "Diesel",
    transmission: "Manual",
    price: 5500,
    image: endeavour,
  },
  {
    id: "baleno",
    name: "Baleno",
    note: "Top model",
    fuel: "Petrol",
    transmission: "Manual",
    price: 2000,
    image: baleno,
  },
  {
    id: "venue",
    name: "Venue",
    fuel: "Petrol",
    transmission: "Manual",
    price: 2500,
    image: venue,
  },
  {
    id: "verna-sx",
    name: "Verna SX",
    year: "2019",
    fuel: "Diesel",
    transmission: "Manual",
    price: 2800,
    image: vernaSx,
  },
  {
    id: "kushaq",
    name: "Kushaq",
    fuel: "Petrol",
    transmission: "Automatic",
    price: 4000,
    image: kushaq,
  },
  {
    id: "ciaz",
    name: "Ciaz",
    fuel: "Diesel",
    transmission: "Manual",
    price: 2800,
    image: ciaz,
  },
  {
    id: "punch",
    name: "Punch",
    fuel: "Petrol",
    transmission: "Automatic",
    price: 1800,
    image: punch,
  },
  {
    id: "xuv-700",
    name: "XUV 700",
    note: "With sunroof",
    fuel: "Diesel",
    transmission: "Manual",
    sunroof: true,
    price: 5500,
    image: xuv700,
  },
  {
    id: "verna-2025",
    name: "Verna",
    year: "2025",
    note: "Top model with sunroof",
    fuel: "Petrol",
    transmission: "Manual",
    sunroof: true,
    price: 4000,
    image: verna2025,
  },
  {
    id: "thar-rwd",
    name: "Thar RWD",
    fuel: "Diesel",
    transmission: "Manual",
    price: 4500,
    image: tharRwd,
  },
  {
    id: "baleno-cng",
    name: "Baleno",
    note: "CNG",
    fuel: "CNG",
    transmission: "Manual",
    price: 2200,
    image: baleno,
  },
];

export const featuredVehicles: Vehicle[] = ["thar-roxx", "scorpio-s11", "dzire"]
  .map((id) => vehicles.find((v) => v.id === id))
  .filter((v): v is Vehicle => Boolean(v));

export type CategoryKey = "Petrol" | "Diesel" | "Manual" | "CNG" | "Sunroof" | "Automatic";

const matchers: Record<CategoryKey, (v: Vehicle) => boolean> = {
  Petrol: (v) => v.fuel === "Petrol",
  Diesel: (v) => v.fuel === "Diesel",
  Manual: (v) => v.transmission === "Manual",
  CNG: (v) => v.fuel === "CNG",
  Sunroof: (v) => Boolean(v.sunroof),
  Automatic: (v) => v.transmission === "Automatic",
};

export const categoryOrder: CategoryKey[] = [
  "Petrol",
  "Diesel",
  "Manual",
  "CNG",
  "Sunroof",
  "Automatic",
];

export function vehiclesInCategory(key: CategoryKey): Vehicle[] {
  return vehicles.filter(matchers[key]);
}

export function vehicleSpec(v: Vehicle): string {
  return [v.year, v.fuel, v.transmission, v.sunroof ? "Sunroof" : null]
    .filter(Boolean)
    .join(" · ");
}

export const formatPrice = (price: number) =>
  `₹${price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
