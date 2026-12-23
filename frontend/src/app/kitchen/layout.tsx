import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ServIQ Kitchen Display System (KDS)",
  description: "Real-time kitchen order management display for ServIQ Restaurant Operating System.",
};

export default function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black text-white font-sans antialiased selection:bg-orange-500 selection:text-white">
      {children}
    </div>
  );
}
