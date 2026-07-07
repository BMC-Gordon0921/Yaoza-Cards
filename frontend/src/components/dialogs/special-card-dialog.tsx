"use client";

import { useActionDialogStore } from "@/stores/action-dialog-store";
import { SwapStealDialog } from "./swap-steal-dialog";
import { PeekHandDialog } from "./peek-hand-dialog";
import { MassDiscardDialog } from "./mass-discard-dialog";
import { SelfDiscardDialog } from "./self-discard-dialog";
import { LegendGambleDialog } from "./legend-gamble-dialog";
import { WildcardAnyDialog } from "./wildcard-any-dialog";
import { TrackDrawDialog } from "./track-draw-dialog";

export function SpecialCardDialogRouter() {
  const action = useActionDialogStore((s) => s.action);

  return (
    <>
      <SwapStealDialog />
      <PeekHandDialog />
      <MassDiscardDialog />
      <SelfDiscardDialog />
      <LegendGambleDialog />
      <WildcardAnyDialog />
      <TrackDrawDialog />
    </>
  );
}
