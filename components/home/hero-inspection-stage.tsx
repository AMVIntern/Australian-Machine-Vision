"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";
import { useMediaQuery } from "@/lib/use-media-query";
import { InspectionCamera3D } from "@/components/home/inspection-camera-3d";
import { InspectionLine } from "@/components/home/inspection-line";

export function HeroInspectionStage() {
  const reduceMotion = useReducedMotion();
  const isDesktopPointer = useMediaQuery(
    "(min-width: 1024px) and (hover: hover) and (pointer: fine)"
  );
  const [webglFailed, setWebglFailed] = React.useState(false);
  const [cameraReady, setCameraReady] = React.useState(false);

  const show3D = isDesktopPointer && !reduceMotion && !webglFailed;

  const handleReadyChange = React.useCallback((ready: boolean) => {
    setCameraReady(ready);
  }, []);

  const handleWebglFail = React.useCallback(() => {
    setWebglFailed(true);
    setCameraReady(false);
  }, []);

  return (
    <>
      <InspectionLine hideCamera={show3D && cameraReady} />
      <InspectionCamera3D
        enabled={show3D}
        onReadyChange={handleReadyChange}
        onWebglFail={handleWebglFail}
      />
    </>
  );
}
