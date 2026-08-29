"use client";

import { Suspense } from "react";
import FuturePotentialPage from "../service2/FuturePotentialPage";

export default function Service3() {
  return (
    <Suspense fallback={null}>
      <div className="h-full w-full">
        <FuturePotentialPage />
      </div>
    </Suspense>
  );
}
