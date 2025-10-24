import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Redirect to appropriate dashboard based on role
    if (path === "/dashboard") {
      if (token?.role?.name === "Atasan") {
        return NextResponse.redirect(new URL("/dashboard/atasan", req.url));
      } else {
        return NextResponse.redirect(new URL("/dashboard/staf", req.url));
      }
    }

    // Block Staf from accessing Atasan routes
    if (path.startsWith("/dashboard/atasan") && token?.role?.name !== "Atasan") {
      return NextResponse.redirect(new URL("/dashboard/staf", req.url));
    }

    // Block Atasan from accessing Staf routes
    if (path.startsWith("/dashboard/staf") && token?.role?.name !== "Staf") {
      return NextResponse.redirect(new URL("/dashboard/atasan", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: ["/dashboard/:path*"],
};