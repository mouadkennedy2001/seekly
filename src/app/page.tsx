import React, { Suspense } from "react";
import { Providers } from "@/components/Providers";
import { SeeklyApp } from "@/components/SeeklyApp";

export default function HomePage() {
  return (
    <Providers>
      <Suspense fallback={<div className="min-h-screen" />}>
        <SeeklyApp />
      </Suspense>
    </Providers>
  );
}
