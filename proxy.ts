import { NextRequest, NextResponse } from "next/server";

export default function proxy(req: NextRequest) {
  const accessToken = req.cookies.get("accessToken");

  const refreshToken = req.cookies.get("refreshToken");

  const protectedRoutes = [
    "/dashboard",
    "/orders",
    "/products",
    "/settings",
    "/profile",
    "/analytics",
    "/reports",
    "/customers",
    "/pricing",
    "/categories",
    "/brands",
  ];

  // Protect all routes in protectedRoutes array
  const isProtectedRoute = protectedRoutes.some((route) =>
    req.nextUrl.pathname.startsWith(route),
  );

  if (isProtectedRoute && !refreshToken) {
    return NextResponse.redirect(new URL("/signin", req.url));
  }

  if (req.nextUrl.pathname.startsWith("/signin")) {
    if (accessToken) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/orders/:path*",
    "/products/:path*",
    "/settings/:path*",
    "/profile/:path*",
    "/analytics/:path*",
    "/reports/:path*",
    "/customers/:path*",
    "/pricing/:path*",
    "/categories/:path*",
    "/brands/:path*",
    "/signin",
  ],
};
