"use client";

import { useState, type ReactNode } from "react";

import Navbar from "@/components/admin/Navbar";
import Sidebar from "@/components/admin/Sidebar";
import { ToastProvider } from "@/components/admin/ToastProvider";

type AdminShellProps = {
  children: ReactNode;
  today: string;
  newCount: number;
};

/* =========================================================
   Estructura del panel: sidebar + navbar + contenido
   ========================================================= */
export default function AdminShell({ children, today, newCount }: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-gray-100">
        <Sidebar collapsed={collapsed} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar
            today={today}
            newCount={newCount}
            collapsed={collapsed}
            onToggleMenu={() => setCollapsed((value) => !value)}
          />

          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
