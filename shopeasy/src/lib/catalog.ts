/** The merchant's price list. The server uses it too, so a browser cannot choose its own price. */

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  tag: string;
  description: string;
  iconGradient: string;
  iconColor: string;
}

export const PRODUCTS: Product[] = [
  {
    id: "headphones",
    name: "ShopEasy Pro Noise-Canceling Headphones",
    category: "Audio",
    price: 2999,
    originalPrice: 5999,
    rating: 4.9,
    reviews: 1248,
    tag: "BESTSELLER",
    description: "Active noise cancellation with 40-hour battery life and spatial audio.",
    iconGradient: "linear-gradient(135deg, #312e81 0%, #4f46e5 100%)",
    iconColor: "#c7d2fe",
  },
  {
    id: "smartwatch",
    name: "QuantumShield Apex Smartwatch Ultra",
    category: "Wearables",
    price: 4499,
    originalPrice: 8999,
    rating: 4.8,
    reviews: 856,
    tag: "NEW RELEASE",
    description: "AMOLED display, ECG monitoring, titanium bezel, 14-day battery.",
    iconGradient: "linear-gradient(135deg, #134e4a 0%, #0f766e 100%)",
    iconColor: "#99f6e4",
  },
  {
    id: "speaker",
    name: "SonicPulse Waterproof Bluetooth Speaker",
    category: "Audio",
    price: 1999,
    originalPrice: 3999,
    rating: 4.7,
    reviews: 620,
    tag: "POPULAR",
    description: "360-degree sound, IPX7 waterproof rating, 24-hour playtime.",
    iconGradient: "linear-gradient(135deg, #0c4a6e 0%, #0284c7 100%)",
    iconColor: "#bae6fd",
  },
  {
    id: "keyboard",
    name: "CyberDesk Wireless Mechanical Keyboard",
    category: "Accessories",
    price: 3299,
    originalPrice: 6499,
    rating: 4.9,
    reviews: 940,
    tag: "TOP RATED",
    description: "Hot-swappable RGB switches, CNC aluminum chassis, triple connectivity.",
    iconGradient: "linear-gradient(135deg, #451a03 0%, #b45309 100%)",
    iconColor: "#fde68a",
  },
];

export interface OrderLine {
  product: Product;
  quantity: number;
}

/** "headphones:1,speaker:2" -> order lines. Unknown ids and bad quantities are refused. */
export function parseItems(items: string): OrderLine[] {
  const lines = items.split(",").map((part) => {
    const [id, qty = "1"] = part.split(":");
    const product = PRODUCTS.find((p) => p.id === id);
    const quantity = Number(qty);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new Error("unknown product or quantity");
    }
    return { product, quantity };
  });
  return lines;
}

export const orderTotal = (lines: OrderLine[]) => lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);

export const orderDescription = (lines: OrderLine[]) =>
  lines.map((l) => (l.quantity > 1 ? `${l.quantity} x ${l.product.name}` : l.product.name)).join(", ");
