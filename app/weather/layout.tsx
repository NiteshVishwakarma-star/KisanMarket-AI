import React from "react";
import { ToolShell } from "@/components/layout/tool-shell";

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolShell>{children}</ToolShell>;
}
