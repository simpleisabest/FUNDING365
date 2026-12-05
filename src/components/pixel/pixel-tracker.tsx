"use client";

import { useEffect } from "react";
import { startPixelTracking } from "@/lib/pixel/client";

/** 자체 재방문 픽셀 + 외부 광고 픽셀 슬롯을 한 번만 켠다. 화면에는 아무 것도 그리지 않는다. */
export function PixelTracker() {
  useEffect(() => {
    startPixelTracking();
  }, []);
  return null;
}
