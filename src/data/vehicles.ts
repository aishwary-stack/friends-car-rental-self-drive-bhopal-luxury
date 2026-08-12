import tharRoxx from "@/assets/hero-thar-roxx.png";
import scorpioS11 from "@/assets/hero-scorpio.png";
import dzire from "@/assets/hero-dzire.png";
import tiago from "@/assets/hero-tiago.png";
import audiA3 from "@/assets/hero-audi-a3.png";
import creta from "@/assets/hero-creta.png";
import venue from "@/assets/hero-venue.png";
import endeavour from "@/assets/hero-endeavour.png";
import baleno from "@/assets/hero-baleno.png";
import vernaSx from "@/assets/hero-verna-sx.png";
import kushaq from "@/assets/hero-kushaq.png";
import ciaz from "@/assets/hero-ciaz.png";
import punch from "@/assets/hero-punch.png";
import xuv700 from "@/assets/hero-xuv700.png";
import verna2025 from "@/assets/hero-verna-2025.png";
import tharRwd from "@/assets/hero-thar-rwd.png";

export type Fuel = "Petrol" | "Diesel" | "CNG";
export type Transmission = "Manual" | "Automatic";

export type Vehicle = {
  id: string;
  brand: string;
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
    brand: "Mahindra",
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
    brand: "Mahindra",
    name: "Scorpio S11",
    fuel: "Diesel",
    transmission: "Manual",
    price: 4000,
    image: scorpioS11,
  },
  {
    id: "dzire",
    brand: "Maruti",
    name: "Dzire",
    year: "2025",
    fuel: "CNG",
    transmission: "Manual",
    price: 2200,
    image: dzire,
  },
  {
    id: "tiago",
    brand: "Tata",
    name: "Tiago",
    year: "2024",
    fuel: "Petrol",
    transmission: "Manual",
    price: 1500,
    image: tiago,
  },
  {
    id: "audi-a3",
    brand: "Audi",
    name: "A3",
    fuel: "Diesel",
    transmission: "Automatic",
    price: 6000,
    image: audiA3,
  },
  {
    id: "creta",
    brand: "Hyundai",
    name: "Creta Facelift",
    year: "2024",
    fuel: "Petrol",
    transmission: "Manual",
    price: 3000,
    image: creta,
  },
  {
    id: "venue-sx",
    brand: "Hyundai",
    name: "Venue SX",
    year: "2024",
    fuel: "Petrol",
    transmission: "Manual",
    price: 2180,
    image: venue,
  },
  {
    id: "endeavour",
    brand: "Ford",
    name: "Endeavour",
    year: "2018",
    fuel: "Diesel",
    transmission: "Manual",
    price: 5500,
    image: endeavour,
  },
  {
    id: "baleno",
    brand: "Maruti",
    name: "Baleno",
    note: "Top model",
    fuel: "Petrol",
    transmission: "Manual",
    price: 2000,
    image: baleno,
  },
  {
    id: "venue",
    brand: "Hyundai",
    name: "Venue",
    fuel: "Petrol",
    transmission: "Manual",
    price: 2500,
    image: venue,
  },
  {
    id: "verna-sx",
    brand: "Hyundai",
    name: "Verna SX",
    year: "2019",
    fuel: "Diesel",
    transmission: "Manual",
    price: 2800,
    image: vernaSx,
  },
  {
    id: "kushaq",
    brand: "Skoda",
    name: "Kushaq",
    fuel: "Petrol",
    transmission: "Automatic",
    price: 4000,
    image: kushaq,
  },
  {
    id: "ciaz",
    brand: "Maruti",
    name: "Ciaz",
    fuel: "Diesel",
    transmission: "Manual",
    price: 2800,
    image: ciaz,
  },
  {
    id: "punch",
    brand: "Tata",
    name: "Punch",
    fuel: "Petrol",
    transmission: "Automatic",
    price: 1800,
    image: punch,
  },
  {
    id: "xuv-700",
    brand: "Mahindra",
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
    brand: "Hyundai",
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
    brand: "Mahindra",
    name: "Thar RWD",
    fuel: "Diesel",
    transmission: "Manual",
    price: 4500,
    image: tharRwd,
  },
  {
    id: "baleno-cng",
    brand: "Maruti",
    name: "Baleno",
    note: "CNG",
    fuel: "CNG",
    transmission: "Manual",
    price: 2200,
    image: baleno,
  },
];

export function vehicleById(id: string): Vehicle | undefined {
  return vehicles.find((v) => v.id === id);
}

export function vehiclesByIds(ids: string[]): Vehicle[] {
  return ids.map(vehicleById).filter((v): v is Vehicle => Boolean(v));
}

export const featuredVehicles: Vehicle[] = vehiclesByIds([
  "thar-roxx",
  "scorpio-s11",
  "dzire",
]);

export type CategoryKey = "petrol" | "diesel" | "manual" | "cng" | "sunroof" | "automatic";

export type Category = {
  key: CategoryKey;
  label: string;
  thumbnailId: string;
  vehicleIds: string[];
};

export const categories: Category[] = [
  {
    key: "petrol",
    label: "Petrol",
    thumbnailId: "tiago",
    vehicleIds: [
      "tiago",
      "creta",
      "venue-sx",
      "baleno",
      "venue",
      "kushaq",
      "punch",
      "verna-2025",
    ],
  },
  {
    key: "diesel",
    label: "Diesel",
    thumbnailId: "audi-a3",
    vehicleIds: [
      "thar-roxx",
      "scorpio-s11",
      "audi-a3",
      "endeavour",
      "verna-sx",
      "ciaz",
      "xuv-700",
      "thar-rwd",
    ],
  },
  {
    key: "manual",
    label: "Manual",
    thumbnailId: "dzire",
    vehicleIds: [
      "thar-roxx",
      "scorpio-s11",
      "dzire",
      "tiago",
      "creta",
      "venue-sx",
      "endeavour",
      "baleno",
      "venue",
      "verna-sx",
      "ciaz",
      "xuv-700",
      "verna-2025",
      "thar-rwd",
      "baleno-cng",
    ],
  },
  {
    key: "cng",
    label: "CNG",
    thumbnailId: "baleno-cng",
    vehicleIds: ["dzire", "baleno-cng"],
  },
  {
    key: "sunroof",
    label: "Sunroof",
    thumbnailId: "thar-roxx",
    vehicleIds: ["thar-roxx", "xuv-700", "verna-2025"],
  },
  {
    key: "automatic",
    label: "Automatic",
    thumbnailId: "audi-a3",
    vehicleIds: ["audi-a3", "kushaq", "punch"],
  },
];

export function categoryByKey(key: string): Category | undefined {
  return categories.find((c) => c.key === key);
}

export function vehicleSpec(v: Vehicle): string {
  return [v.year, v.fuel, v.transmission, v.sunroof ? "Sunroof" : null]
    .filter(Boolean)
    .join(" · ");
}

export const formatPrice = (price: number) =>
  `₹${price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
