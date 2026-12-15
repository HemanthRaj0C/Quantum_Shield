/**
 * The merchant.
 *   GET   a fresh demo RSA public key for one checkout
 *         ?order=ID returns an accepted order, for the receipt page
 *   POST  { envelope }  classical payment: decrypted here with the private key
 *         { payment }   payment already opened by the QuantumShield proxy
 */
import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { orderDescription, orderTotal, parseItems } from "@/lib/catalog";
import { openClassical, type Envelope, type ToyPrivateKey } from "@/lib/envelope";
import { generateToyKey } from "@/lib/toyRsa";

// Kept on globalThis so that a development reload does not lose keys mid-checkout.
const store = globalThis as typeof globalThis & { toyKeys?: Map<string, ToyPrivateKey>; orders?: Map<string, object> };
const keys = (store.toyKeys ??= new Map());
const orders = (store.orders ??= new Map());

const refuse = (error: string, status = 400) => NextResponse.json({ status: "FAILED", error }, { status });

export async function GET(req: Request) {
  const orderId = new URL(req.url).searchParams.get("order");
  if (orderId !== null) {
    const order = orders.get(orderId);
    return order ? NextResponse.json(order) : refuse("No such order.", 404);
  }
  const { kid, n, e, d } = generateToyKey();
  keys.set(kid, { n, d });
  if (keys.size > 500) keys.delete(keys.keys().next().value!);
  return NextResponse.json({ mode: "classical", rsa: { kid, n, e } });
}

interface Payment {
  method?: string;
  items?: string;
  amount?: number;
  card_number?: string;
  upi_id?: string;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { envelope?: Envelope; payment?: Payment } | null;
  let payment: Payment;

  if (body?.envelope) {
    const kid = body.envelope.rsa?.kid ?? "";
    const key = keys.get(kid);
    if (!key) return refuse("This payment key is unknown or already used.", 409);
    try {
      payment = openClassical(body.envelope, key) as Payment;
    } catch {
      return refuse("The payment could not be decrypted.");
    }
    keys.delete(kid); // one key, one payment: a replayed request is refused
  } else if (body?.payment) {
    payment = body.payment;
  } else {
    return refuse("No payment in the request.");
  }

  let lines;
  try {
    lines = parseItems(payment.items ?? "");
  } catch {
    return refuse("Unknown product in the order.");
  }
  const amount = orderTotal(lines);
  if (payment.amount !== amount) return refuse("The amount does not match the price list.");
  const hasDetails = payment.method === "upi" ? payment.upi_id?.includes("@") : /^[\d ]{13,23}$/.test(payment.card_number ?? "");
  if (!hasDetails) return refuse("Payment details are missing or invalid.");

  const order = {
    status: "SUCCESS",
    order_id: `SE-${randomBytes(4).toString("hex").toUpperCase()}`,
    amount,
    product: orderDescription(lines),
    method: payment.method,
    merchant: "ShopEasy Store",
    timestamp: new Date().toISOString(),
    decrypted_here: Boolean(body.envelope), // all the shop itself can know about how it arrived
  };
  orders.set(order.order_id, order);
  if (orders.size > 500) orders.delete(orders.keys().next().value!);
  return NextResponse.json(order);
}
