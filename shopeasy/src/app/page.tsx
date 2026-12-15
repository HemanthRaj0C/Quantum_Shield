"use client";

import Pill from "@/components/Pill";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Search, ShoppingCart, Trash2, X } from "lucide-react";
import ProductIcon from "@/components/ProductIcon";
import { PRODUCTS, type Product } from "@/lib/catalog";

interface CartItem extends Product {
  quantity: number;
}

export default function ShopEasyHomePage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  
  const [cart, setCart] = useState<CartItem[]>([]);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  function addToCart(product: Product) {
    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === product.id);
      if (existing) {
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  }

  function updateQuantity(id: string, delta: number) {
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  }

  function removeFromCart(id: string) {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  }

  function handleCheckout() {
    setIsCartOpen(false);
    if (cart.length === 0) return;
    router.push(`/checkout?items=${cart.map((i) => `${i.id}:${i.quantity}`).join(",")}`);
  }

  const filteredProducts = PRODUCTS.filter((p) => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <main className="shop">
      <section className="hero" onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--px", String(((e.clientX - box.left) / box.width - 0.5) * 2));
        e.currentTarget.style.setProperty("--py", String(((e.clientY - box.top) / box.height - 0.5) * 2));
      }}>
        <div>
          <h1>Everyday electronics, made easy.</h1>
          <p className="muted">Headphones, a watch, a speaker and a keyboard. Pay by card or UPI.</p>
          <a href="#products" className="btn">Browse products</a>
        </div>
        <div className="stage" aria-hidden>
          <div className="float a"><ProductIcon id="headphones" size={96} /></div>
          <div className="float b"><ProductIcon id="smartwatch" size={52} /></div>
          <div className="float c"><ProductIcon id="speaker" size={56} /></div>
        </div>
      </section>

      <div id="products" className="row between" style={{ marginTop: 40, scrollMarginTop: 80 }}>
        <h2>All products</h2>
        <div className="row">
          <label style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: 13, color: "var(--text-2)" }} />
            <input className="input" type="search" aria-label="Search products" placeholder="Search products" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)} style={{ paddingLeft: 36, width: 220 }} />
          </label>
          <button className="btn quiet" onClick={() => setIsCartOpen(true)}>
            <ShoppingCart size={17} /> Cart <span key={totalCartCount} className="pop" style={{ color: "var(--accent)" }}>{totalCartCount}</span>
          </button>
        </div>
      </div>

      <div className="tabs">
        <Pill />
        {["All", "Audio", "Wearables", "Accessories"].map((cat) => (
          <button key={cat} aria-pressed={selectedCategory === cat} onClick={() => setSelectedCategory(cat)}>{cat}</button>
        ))}
      </div>

      {filteredProducts.length === 0 && <p className="muted">No product matches that search.</p>}
      <div className="grid">
        {filteredProducts.map((product) => (
          <article key={product.id} data-glow className="product">
            <div className="tile"><ProductIcon id={product.id} size={64} /></div>
            <div style={{ flex: 1 }}>
              <h3>{product.name}</h3>
              <p className="muted small" style={{ marginTop: 4 }}>{product.description}</p>
            </div>
            <p className="price">₹{product.price.toLocaleString("en-IN")}</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button type="button" className="btn quiet" onClick={() => addToCart(product)}>Add to Cart</button>
              <Link href={`/checkout?items=${product.id}:1`} className="btn">Buy Now</Link>
            </div>
          </article>
        ))}
      </div>

      {isCartOpen && (
        <div className="drawer-wrap" onKeyDown={(e) => e.key === "Escape" && setIsCartOpen(false)}>
          <div className="scrim" onClick={() => setIsCartOpen(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your cart">
            <div className="row between" style={{ padding: 20, borderBottom: "1px solid var(--line)" }}>
              <h2>Your cart ({totalCartCount})</h2>
              <button className="icon-btn" autoFocus aria-label="Close cart" onClick={() => setIsCartOpen(false)}><X size={16} /></button>
            </div>

            <div className="stack" style={{ padding: 20, flex: 1, overflowY: "auto" }}>
              {cart.length === 0 && <p className="muted">Your cart is empty. Add something from the shop.</p>}
              {cart.map((item) => (
                <div key={item.id} className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                  <div className="tile" style={{ width: 56, height: 56, aspectRatio: "auto", background: "var(--surface-2)", flexShrink: 0 }}>
                    <ProductIcon id={item.id} size={26} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 className="small">{item.name}</h3>
                    <p className="muted small">₹{item.price.toLocaleString("en-IN")}</p>
                    <div className="row" style={{ marginTop: 8 }}>
                      <button className="icon-btn" aria-label={`One fewer ${item.name}`} onClick={() => updateQuantity(item.id, -1)}><Minus size={13} /></button>
                      <span>{item.quantity}</span>
                      <button className="icon-btn" aria-label={`One more ${item.name}`} onClick={() => updateQuantity(item.id, 1)}><Plus size={13} /></button>
                    </div>
                  </div>
                  <button className="icon-btn" aria-label={`Remove ${item.name}`} onClick={() => removeFromCart(item.id)}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>

            {cart.length > 0 && (
              <div className="stack" style={{ padding: 20, borderTop: "1px solid var(--line)" }}>
                <div className="row between">
                  <span>Total</span>
                  <span className="price">₹{totalCartPrice.toLocaleString("en-IN")}</span>
                </div>
                <button className="btn" onClick={handleCheckout}>Proceed to Checkout</button>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
