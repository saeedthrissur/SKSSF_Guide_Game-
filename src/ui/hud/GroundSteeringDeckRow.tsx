import React from 'react';
import { motion } from 'motion/react';
import { HudDraggableBlock } from '../../controls/HudDraggableBlock';
import type { HudBlockId, HudOffsetMap } from '../../controls/hudLayoutPersistence';
import type { HudControlId, HudControlVisibilityMode } from '../../utils/hudControlRegistry';

interface GroundSteeringDeckRowProps {
  visible: boolean;
  hudScale: number;
  driverSide: 'left' | 'right';
  layoutEditMode: boolean;
  hudOffsets: HudOffsetMap;
  visOf: (id: HudControlId) => HudControlVisibilityMode;
  handleHudDragDelta: (blockId: HudBlockId, dx: number, dy: number) => void;
  handleHudDragEnd: (blockId: HudBlockId) => void;
  steeringDeckNode: React.ReactNode;
  pedalsDeckNode: React.ReactNode;
}

export const GroundSteeringDeckRow: React.FC<GroundSteeringDeckRowProps> = ({
  visible,
  hudScale,
  driverSide,
  layoutEditMode,
  hudOffsets,
  visOf,
  handleHudDragDelta,
  handleHudDragEnd,
  steeringDeckNode,
  pedalsDeckNode,
}) => {
  if (!visible) return null;

  const steeringBlock =
    visOf('steering') === 'hud' ? (
      <HudDraggableBlock
        blockId="steering"
        label="സ്റ്റിയറിംഗ്"
        editMode={layoutEditMode}
        offset={hudOffsets.steering}
        onDragDelta={handleHudDragDelta}
        onDragEnd={handleHudDragEnd}
      >
        {steeringDeckNode}
      </HudDraggableBlock>
    ) : (
      <div />
    );

  const pedalsBlock =
    visOf('pedals') === 'hud' ? (
      <HudDraggableBlock
        blockId="pedals"
        label="പെഡലുകൾ"
        editMode={layoutEditMode}
        offset={hudOffsets.pedals}
        onDragDelta={handleHudDragDelta}
        onDragEnd={handleHudDragEnd}
      >
        {pedalsDeckNode}
      </HudDraggableBlock>
    ) : (
      <div />
    );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      style={{ transform: `scale(${hudScale})`, transformOrigin: 'bottom center' }}
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-1.5 sm:p-2 flex items-end justify-between gap-2"
    >
      {driverSide === 'left' ? (
        <>
          {steeringBlock}
          {pedalsBlock}
        </>
      ) : (
        <>
          {pedalsBlock}
          {steeringBlock}
        </>
      )}
    </motion.div>
  );
};
