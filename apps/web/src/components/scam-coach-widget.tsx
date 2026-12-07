"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { ScamCoachChat } from "@/components/scam-coach-chat";
import { Button } from "@/components/ui/button";

export function ScamCoachWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname === "/coach") return null;

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {open ? (
        <div className="w-[calc(100vw-2rem)] sm:w-96 rounded-2xl border border-border bg-card p-4 shadow-2xl">
          <div className="flex justify-end mb-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setOpen(false)}
              aria-label="Close Scam Coach widget"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <ScamCoachChat compact />
        </div>
      ) : (
        <Button
          type="button"
          variant="accent"
          size="lg"
          className="rounded-full shadow-lg"
          onClick={() => setOpen(true)}
          aria-label="Open Scam Coach chat"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline">Scam Coach</span>
        </Button>
      )}
    </div>
  );
}
