"use client";

import React from "react";
import { Menu } from "lucide-react";
import { useSidebar } from "./SidebarContext";

export function MobileMenuToggle() {
  const { toggle } = useSidebar();

  return (
    <button
      onClick={toggle}
      className="md:hidden p-2 -ml-2 mr-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl transition-colors"
      aria-label="Toggle mobile menu"
    >
      <Menu className="w-5 h-5" />
    </button>
  );
}
