/**
 * Drag-and-Drop HUD Block Wrapper for In-Game Layout Customization
 */
import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { Move } from 'lucide-react';
import type { HudBlockId } from './hudLayoutPersistence';

export const HudDraggableBlock: React.FC<{
  blockId: HudBlockId;
  label: string;
  editMode: boolean;
  offset: { dx: number; dy: number };
  onDragDelta: (id: HudBlockId, dx: number, dy: number) => void;
  onDragEnd: (id: HudBlockId) => void;
  className?: string;
  children: React.ReactNode;
}> = ({ blockId, label, editMode, offset, onDragDelta, onDragEnd, className = '', children }) => {
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(
    null
  );

  return (
    <motion.div
      data-hud-block={blockId}
      animate={{ x: offset.dx, y: offset.dy }}
      transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.5 }}
      className={`relative ${className} ${
        editMode
          ? 'ring-2 ring-dashed ring-amber-300 rounded-xl bg-amber-400/10 cursor-grab active:cursor-grabbing touch-none z-40'
          : ''
      }`}
      onPointerDown={(e) => {
        if (!editMode) return;
        e.preventDefault();
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        dragRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          origDx: offset.dx,
          origDy: offset.dy,
        };
      }}
      onPointerMove={(e) => {
        if (!editMode || !dragRef.current) return;
        e.preventDefault();
        const dx = Math.round(dragRef.current.origDx + (e.clientX - dragRef.current.startX));
        const dy = Math.round(dragRef.current.origDy + (e.clientY - dragRef.current.startY));
        onDragDelta(blockId, dx, dy);
      }}
      onPointerUp={(e) => {
        if (!editMode || !dragRef.current) return;
        e.preventDefault();
        dragRef.current = null;
        onDragEnd(blockId);
      }}
      onPointerCancel={() => {
        if (dragRef.current) {
          dragRef.current = null;
          onDragEnd(blockId);
        }
      }}
    >
      {editMode && (
        <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[8px] font-black shadow whitespace-nowrap">
          <Move className="w-2.5 h-2.5 shrink-0" />
          <span>{label}</span>
        </div>
      )}
      <div className={editMode ? 'pointer-events-none opacity-90' : ''}>{children}</div>
    </motion.div>
  );
};

// Minimal Digital-Only Speed Number Chip (zero bulky gauge, zero steering overlap!)
