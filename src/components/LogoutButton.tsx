"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Button } from "./ui/button";

export function LogoutButton() {
  return (
    <Button 
      variant="outline" 
      className="w-full justify-start text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
      onClick={() => signOut({ callbackUrl: "/login" })}
    >
      <LogOut className="w-4 h-4 mr-2" />
      Sign out
    </Button>
  );
}
