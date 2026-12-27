// app/layout.tsx (TypeScript version, App Router)
import "../globals.css";
import { SiteHeader } from "../components/Site/SiteHeader";

export const metadata = {
  title: "JamboBridge Turkey | Merchant Platform",
  description:
    "JamboBridge Turkey connects East African merchants and buyers with Turkish trade partners. JamboBridge Global is the planned next platform for markets such as China and India.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
