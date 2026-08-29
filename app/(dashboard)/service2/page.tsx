"use client";

import { Suspense } from "react";
import GovSubsidyPage from "../service3/FriendGovSubsidySandbox";

function Service2Content() {
  return <GovSubsidyPage />;
}

export default function Service2Page() {
  return (
    <Suspense fallback={null}>
      <Service2Content />
    </Suspense>
  );
}
