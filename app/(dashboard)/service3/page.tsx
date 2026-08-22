"use client";

import { Suspense } from "react";
import GovSubsidyPage from "./FriendGovSubsidySandbox";

export default function Service3() {
  return (
    <Suspense fallback={null}>
      <div className="h-full w-full">
        <GovSubsidyPage />
      </div>
    </Suspense>
  );
}
