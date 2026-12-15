/** The merchant's price list. The server uses it too, so a browser cannot choose its own price. */

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
}

export const PRODUCTS: Product[] = [
  {
    id: "headphones",
    name: "ShopEasy Pro Noise-Canceling Headphones",
    category: "Audio",
    price: 2999,
    description: "Active noise cancellation with 40-hour battery life and spatial audio.",
  },
  {
    id: "smartwatch",
    name: "QuantumShield Apex Smartwatch Ultra",
    category: "Wearables",
    price: 4499,
    description: "AMOLED display, ECG monitoring, titanium bezel, 14-day battery.",
  },
  {
    id: "speaker",
    name: "SonicPulse Waterproof Bluetooth Speaker",
    category: "Audio",
    price: 1999,
    description: "360-degree sound, IPX7 waterproof rating, 24-hour playtime.",
  },
  {
    id: "keyboard",
    name: "CyberDesk Wireless Mechanical Keyboard",
    category: "Accessories",
    price: 3299,
    description: "Hot-swappable RGB switches, CNC aluminum chassis, triple connectivity.",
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
