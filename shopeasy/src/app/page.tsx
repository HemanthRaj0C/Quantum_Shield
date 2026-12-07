"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, ShieldCheck, Truck, RotateCcw, Star, ShoppingCart, Search, X, Plus, Minus, Trash2, ArrowRight, Headphones, Watch, Volume2, Keyboard } from "lucide-react";

interface Product {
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

interface CartItem extends Product {
  quantity: number;
}

const PRODUCTS: Product[] = [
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

export default function ShopEasyHomePage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  
  // Real Cart Items State
  const [cart, setCart] = useState<CartItem[]>([
    { ...PRODUCTS[0], quantity: 1 } // Pre-fill with Headphones for quick demo
  ]);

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
    router.push(`/checkout?amount=${totalCartPrice}`);
  }

  const filteredProducts = PRODUCTS.filter((p) => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="shopeasy-container" style={{ position: "relative" }}>
      
      {/* Top Banner / Store Header Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0 24px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            ShopEasy Electronics & Gadgets
          </h1>
          <p style={{ color: "#64748b", fontSize: "14px", marginTop: "4px" }}>
            Premium certified electronics delivered with fast express shipping across India.
          </p>
        </div>

        {/* Search & Cart Bar */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ position: "relative" }}>
            <Search size={16} color="#64748b" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: "10px 14px 10px 36px", borderRadius: "10px", border: "1px solid #cbd5e1",
                background: "#ffffff", fontSize: "13px", outline: "none", width: "220px",
              }}
            />
          </div>

          {/* Cart Button Toggle */}
          <button
            onClick={() => setIsCartOpen(!isCartOpen)}
            style={{
              cursor: "pointer", background: "#ffffff", padding: "10px 16px", borderRadius: "10px",
              border: "1px solid #cbd5e1", display: "flex", alignItems: "center", gap: "8px",
              fontWeight: 700, fontSize: "14px", color: "#0f172a", transition: "all 0.2s ease",
            }}
          >
            <ShoppingCart size={18} color="#4f46e5" />
            <span>Cart</span>
            <span style={{ background: "#4f46e5", color: "#fff", fontSize: "11px", fontWeight: 800, padding: "2px 8px", borderRadius: "10px" }}>
              {totalCartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "28px", borderBottom: "1px solid #e2e8f0", paddingBottom: "14px" }}>
        {["All", "Audio", "Wearables", "Accessories"].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className="category-tab"
            style={{
              background: selectedCategory === cat ? "#4f46e5" : "#f1f5f9",
              color: selectedCategory === cat ? "#ffffff" : "#475569",
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Catalog Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: "24px" }}>
        {filteredProducts.map((product) => {
          const ProductIcon =
            product.id === "headphones" ? Headphones :
            product.id === "smartwatch" ? Watch :
            product.id === "speaker" ? Volume2 :
            Keyboard;

          return (
          <div
            key={product.id}
            className="shopeasy-card product-card"
            style={{ padding: "24px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative" }}
          >
            <div>
              {/* Product Visual Box — gradient + icon */}
              <div
                className="product-image-box"
                style={{ background: product.iconGradient, position: "relative" }}
              >
                <ProductIcon size={52} color={product.iconColor} strokeWidth={1.5} />
                
                {/* Tag Badge */}
                <span style={{
                  position: "absolute",
                  top: "12px",
                  right: "12px",
                  background: "rgba(255, 255, 255, 0.9)",
                  backdropFilter: "blur(4px)",
                  color: "#1e1b4b",
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "4px 10px",
                  borderRadius: "20px",
                  letterSpacing: "0.04em",
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                  zIndex: 2,
                }}>
                  {product.tag}
                </span>
              </div>

              {/* Product Info */}
              <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#eab308", marginBottom: "6px" }}>
                <Star size={14} fill="#eab308" />
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>{product.rating}</span>
                <span style={{ fontSize: "12px", color: "#64748b" }}>({product.reviews})</span>
              </div>

              <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", marginBottom: "6px", lineHeight: "1.3" }}>
                {product.name}
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", lineHeight: "1.5", marginBottom: "16px" }}>
                {product.description}
              </p>
            </div>

            {/* Price & Action */}
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "14px" }}>
                <span style={{ fontSize: "22px", fontWeight: 900, color: "#4f46e5" }}>₹{product.price.toLocaleString()}</span>
                <span style={{ fontSize: "14px", color: "#94a3b8", textDecoration: "line-through" }}>₹{product.originalPrice.toLocaleString()}</span>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#16a34a", background: "#dcfce7", padding: "2px 6px", borderRadius: "4px" }}>
                  {Math.round((1 - product.price / product.originalPrice) * 100)}% OFF
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => addToCart(product)}
                  style={{
                    padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1",
                    background: "#ffffff", color: "#0f172a", fontWeight: 700, fontSize: "12px", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                    transition: "all 0.2s ease",
                  }}
                >
                  <ShoppingCart size={14} /> Add to Cart
                </button>
                <Link
                  href={`/checkout?product=${product.id}&amount=${product.price}`}
                  className="btn-shopeasy"
                  style={{ padding: "10px", fontSize: "12px", textAlign: "center" }}
                >
                  Buy Now
                </Link>
              </div>
            </div>

          </div>
          );
        })}
      </div>

      {/* Trust Footer Banner */}
      <div className="shopeasy-card" style={{ padding: "20px 30px", marginTop: "40px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Truck size={24} color="#4f46e5" />
          <div>
            <h4 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: 0 }}>Free Express Shipping</h4>
            <p style={{ fontSize: "11px", color: "#64748b", margin: "2px 0 0" }}>Dispatched within 24 hours</p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <RotateCcw size={24} color="#4f46e5" />
          <div>
            <h4 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: 0 }}>7-Day Replacements</h4>
            <p style={{ fontSize: "11px", color: "#64748b", margin: "2px 0 0" }}>Hassle-free return policy</p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <ShieldCheck size={24} color="#4f46e5" />
          <div>
            <h4 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: 0 }}>Secure Payments</h4>
            <p style={{ fontSize: "11px", color: "#64748b", margin: "2px 0 0" }}>Encrypted Checkout</p>
          </div>
        </div>
      </div>

      {/* ── SHOPPING CART SLIDE-OVER DRAWER MODAL ───────────────────────── */}
      {isCartOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", justifyContent: "flex-end" }}>
          {/* Backdrop */}
          <div
            onClick={() => setIsCartOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.5)", backdropFilter: "blur(4px)" }}
          />

          {/* Drawer Panel */}
          <div
            style={{
              position: "relative", width: "100%", maxWidth: "420px", background: "#ffffff", height: "100%",
              boxShadow: "-4px 0 24px rgba(0,0,0,0.15)", display: "flex", flexDirection: "column", justifyContent: "space-between", zIndex: 101,
            }}
          >
            {/* Drawer Header */}
            <div style={{ padding: "20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <ShoppingCart size={22} color="#4f46e5" />
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Your Shopping Cart ({totalCartCount})
                </h3>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Cart Items List */}
            <div style={{ padding: "20px", flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#64748b" }}>
                  <ShoppingCart size={48} color="#cbd5e1" style={{ margin: "0 auto 12px" }} />
                  <p style={{ fontWeight: 700, fontSize: "15px", color: "#0f172a" }}>Your cart is empty</p>
                  <p style={{ fontSize: "13px" }}>Add items from the store catalog to proceed.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} style={{ display: "flex", gap: "12px", padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0", alignItems: "center" }}>
                    <div style={{ width: "48px", height: "48px", borderRadius: "10px", background: item.iconGradient, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {item.id === "headphones" ? <Headphones size={22} color={item.iconColor} strokeWidth={1.5} /> :
                       item.id === "smartwatch"  ? <Watch       size={22} color={item.iconColor} strokeWidth={1.5} /> :
                       item.id === "speaker"     ? <Volume2     size={22} color={item.iconColor} strokeWidth={1.5} /> :
                                                   <Keyboard    size={22} color={item.iconColor} strokeWidth={1.5} />
                      }
                    </div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: 0, lineHeight: "1.3" }}>
                        {item.name}
                      </h4>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: "#4f46e5", marginTop: "2px" }}>
                        ₹{item.price.toLocaleString()}
                      </div>
                      
                      {/* Quantity Controls */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px" }}>
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          style={{ width: "22px", height: "22px", borderRadius: "4px", border: "1px solid #cbd5e1", background: "#ffffff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          style={{ width: "22px", height: "22px", borderRadius: "4px", border: "1px solid #cbd5e1", background: "#ffffff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444", padding: "4px" }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Cart Footer & Checkout Action */}
            {cart.length > 0 && (
              <div style={{ padding: "20px", borderTop: "1px solid #e2e8f0", background: "#ffffff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px", fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                  <span>Total Amount:</span>
                  <span style={{ color: "#4f46e5" }}>₹{totalCartPrice.toLocaleString()}</span>
                </div>

                <button
                  onClick={handleCheckout}
                  className="btn-shopeasy"
                  style={{ width: "100%", padding: "14px", fontSize: "15px", textAlign: "center" }}
                >
                  Proceed to Checkout <ArrowRight size={18} />
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
