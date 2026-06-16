import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;
    
    // Admin tidak boleh akses cart API
    if (path.startsWith("/api/cart") && token?.role === "ADMIN") {
      return NextResponse.json({ error: "Admin cannot access cart" }, { status: 403 });
    }
    
    // Admin tidak boleh akses halaman cart
    if (path === "/cart" && token?.role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin/dashboard", req.url));
    }
    
    // Jika sudah login dan mencoba akses login/register, redirect ke home
    if (token && (path === "/login" || path === "/register")) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    
    // Jika belum login dan mencoba akses protected route, redirect ke login
    if (!token && (path.startsWith("/admin") || path.startsWith("/user") || path === "/cart" || path === "/checkout")) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    
    // Jika bukan admin mencoba akses admin route, redirect ke home
    if (path.startsWith("/admin") && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => true,
    },
  }
);

export const config = {
  matcher: [
    "/admin/:path*", 
    "/user/:path*", 
    "/cart", 
    "/checkout",
    "/login", 
    "/register",
    "/api/cart/:path*",
    "/api/admin/:path*",
    "/api/user/:path*",
    "/api/orders/:path*"
  ],
};