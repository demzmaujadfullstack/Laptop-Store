"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { ShoppingCart, User, LogOut, Search, Laptop, Menu, X, LayoutDashboard, Package } from "lucide-react";

export default function Navbar() {
  const { data: session } = useSession();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";
  const isLoggedIn = !!session;

  // Fetch cart count ONLY for non-admin users
  useEffect(() => {
    if (session && !isAdmin) {
      fetch("/api/cart/count")
        .then((res) => res.json())
        .then((data) => setCartCount(data.count || 0))
        .catch(() => setCartCount(0));
    }
  }, [session, isAdmin]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/?search=${encodeURIComponent(search)}`);
      setIsMenuOpen(false);
    }
  };

  return (
    <nav className="fixed top-0 w-full bg-white shadow-md z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 text-xl font-bold text-blue-600" onClick={() => setIsMenuOpen(false)}>
            <Laptop size={24} />
            <span>LaptopStore</span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-gray-600 hover:text-blue-600">Home</Link>
            <Link href="/products" className="text-gray-600 hover:text-blue-600">Produk</Link>
          </div>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-4">
            <input
              type="text"
              placeholder="Cari laptop..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="submit" className="px-4 bg-blue-600 text-white rounded-r-lg hover:bg-blue-700">
              <Search size={20} />
            </button>
          </form>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-4">
            <Link href="/blog" className="text-gray-600 hover:text-blue-600">
  Blog
</Link>
            {isLoggedIn ? (
              <>
                {/* Cart - HANYA untuk NON-ADMIN */}
                {!isAdmin && (
                  <Link href="/cart" className="relative text-gray-600 hover:text-blue-600">
                    <ShoppingCart size={24} />
                    {cartCount > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                )}
                
                {/* Dashboard Admin - HANYA untuk ADMIN */}
                {isAdmin && (
                  <Link href="/admin/dashboard" className="flex items-center gap-1 bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700">
                    <LayoutDashboard size={18} />
                    <span className="text-sm">Dashboard</span>
                  </Link>
                )}
                
                {/* User Dashboard */}
                <Link href="/user/dashboard" className="text-gray-600 hover:text-blue-600">
                  <User size={24} />
                </Link>
                
                <button onClick={() => signOut()} className="text-gray-600 hover:text-red-600">
                  <LogOut size={24} />
                </button>
              </>
            ) : (
              <Link href="/login" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden">
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t">
            {/* Mobile Navigation Links */}
            <div className="flex flex-col gap-2 mb-4">
              <Link href="/" className="py-2" onClick={() => setIsMenuOpen(false)}>Home</Link>
              <Link href="/products" className="py-2" onClick={() => setIsMenuOpen(false)}>Produk</Link>
              <Link href="/blog" className="py-2" onClick={() => setIsMenuOpen(false)}>
  Blog
</Link>
            </div>

            {/* Mobile Search */}
            <form onSubmit={handleSearch} className="flex mb-4">
              <input
                type="text"
                placeholder="Cari laptop..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button type="submit" className="px-4 bg-blue-600 text-white rounded-r-lg">
                <Search size={20} />
              </button>
            </form>
            
            <div className="flex flex-col gap-3">
              {isLoggedIn ? (
                <>
                  {/* Cart - HANYA untuk NON-ADMIN */}
                  {!isAdmin && (
                    <Link href="/cart" className="flex items-center gap-2 py-2" onClick={() => setIsMenuOpen(false)}>
                      <ShoppingCart size={20} /> Keranjang {cartCount > 0 && `(${cartCount})`}
                    </Link>
                  )}
                  
                  {/* Dashboard Admin - HANYA untuk ADMIN */}
                  {isAdmin && (
                    <Link href="/admin/dashboard" className="flex items-center gap-2 py-2 text-blue-600 font-semibold" onClick={() => setIsMenuOpen(false)}>
                      <LayoutDashboard size={20} /> Dashboard Admin
                    </Link>
                  )}
                  
                  <Link href="/user/dashboard" className="flex items-center gap-2 py-2" onClick={() => setIsMenuOpen(false)}>
                    <User size={20} /> Dashboard User
                  </Link>
                  
                  <Link href="/user/orders" className="flex items-center gap-2 py-2" onClick={() => setIsMenuOpen(false)}>
                    <Package size={20} /> Riwayat Pesanan
                  </Link>
                  
                  <button onClick={() => signOut()} className="flex items-center gap-2 py-2 text-red-600 text-left">
                    <LogOut size={20} /> Logout
                  </button>
                </>
              ) : (
                <Link href="/login" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-center" onClick={() => setIsMenuOpen(false)}>
                  Login
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}