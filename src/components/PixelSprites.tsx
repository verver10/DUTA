import React from 'react';

interface PixelMoleProps {
  hit: boolean;
  className?: string;
}

export const PixelMoleSprite: React.FC<PixelMoleProps> = ({ hit, className = '' }) => {
  return (
    <svg
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Ears */}
      <rect x="3" y="3" width="3" height="3" fill="#5c361a" />
      <rect x="4" y="4" width="1" height="1" fill="#fca5a5" />
      <rect x="14" y="3" width="3" height="3" fill="#5c361a" />
      <rect x="15" y="4" width="1" height="1" fill="#fca5a5" />

      {/* Head & Body outline */}
      <rect x="5" y="2" width="10" height="2" fill="#45250e" />
      <rect x="4" y="4" width="12" height="14" fill="#45250e" />
      <rect x="3" y="6" width="14" height="12" fill="#45250e" />

      {/* Fur fill */}
      <rect x="5" y="3" width="10" height="15" fill="#8b5226" />
      <rect x="4" y="5" width="12" height="13" fill="#8b5226" />

      {/* Top head highlight */}
      <rect x="6" y="4" width="6" height="2" fill="#a86734" />

      {/* Light belly / snout patch */}
      <rect x="6" y="10" width="8" height="6" fill="#f3d2a7" />
      <rect x="5" y="11" width="10" height="4" fill="#f3d2a7" />

      {hit ? (
        <>
          {/* Left dizzy X eye */}
          <rect x="5" y="7" width="1" height="1" fill="#1e1b18" />
          <rect x="7" y="7" width="1" height="1" fill="#1e1b18" />
          <rect x="6" y="8" width="1" height="1" fill="#1e1b18" />
          <rect x="5" y="9" width="1" height="1" fill="#1e1b18" />
          <rect x="7" y="9" width="1" height="1" fill="#1e1b18" />

          {/* Right dizzy X eye */}
          <rect x="12" y="7" width="1" height="1" fill="#1e1b18" />
          <rect x="14" y="7" width="1" height="1" fill="#1e1b18" />
          <rect x="13" y="8" width="1" height="1" fill="#1e1b18" />
          <rect x="12" y="9" width="1" height="1" fill="#1e1b18" />
          <rect x="14" y="9" width="1" height="1" fill="#1e1b18" />

          {/* Bump / plaster on head */}
          <rect x="9" y="3" width="3" height="2" fill="#ef4444" />
          <rect x="10" y="2" width="1" height="1" fill="#fca5a5" />

          {/* Surprised mouth */}
          <rect x="9" y="13" width="2" height="2" fill="#1e1b18" />
        </>
      ) : (
        <>
          {/* Left & Right shiny eyes */}
          <rect x="6" y="7" width="2" height="2" fill="#111827" />
          <rect x="6" y="7" width="1" height="1" fill="#ffffff" />
          <rect x="12" y="7" width="2" height="2" fill="#111827" />
          <rect x="12" y="7" width="1" height="1" fill="#ffffff" />

          {/* Rosy pixel cheeks */}
          <rect x="4" y="10" width="2" height="1" fill="#fb7185" />
          <rect x="14" y="10" width="2" height="1" fill="#fb7185" />

          {/* Pink nose */}
          <rect x="9" y="10" width="2" height="2" fill="#f43f5e" />

          {/* Whiskers */}
          <rect x="3" y="12" width="2" height="1" fill="#3b1f0c" />
          <rect x="15" y="12" width="2" height="1" fill="#3b1f0c" />

          {/* Cute buck tooth / smile */}
          <rect x="8" y="13" width="4" height="1" fill="#45250e" />
          <rect x="9" y="14" width="2" height="1" fill="#ffffff" />
        </>
      )}

      {/* Front paws */}
      <rect x="4" y="16" width="3" height="2" fill="#e2b483" />
      <rect x="13" y="16" width="3" height="2" fill="#e2b483" />
    </svg>
  );
};

export const PixelTrophySprite: React.FC<{ rank: 1 | 2 | 3; className?: string }> = ({
  rank,
  className = '',
}) => {
  const palette =
    rank === 1
      ? { main: '#f59e0b', hi: '#fde047', shade: '#b45309' }
      : rank === 2
        ? { main: '#cbd5e1', hi: '#f8fafc', shade: '#64748b' }
        : { main: '#d97706', hi: '#fdba74', shade: '#7c2d12' };

  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Cup handles */}
      <rect x="1" y="2" width="2" height="3" fill={palette.shade} />
      <rect x="9" y="2" width="2" height="3" fill={palette.shade} />
      {/* Cup body */}
      <rect x="3" y="1" width="6" height="5" fill={palette.main} />
      <rect x="4" y="2" width="2" height="3" fill={palette.hi} />
      <rect x="4" y="6" width="4" height="1" fill={palette.shade} />
      {/* Stem */}
      <rect x="5" y="7" width="2" height="2" fill={palette.main} />
      {/* Base */}
      <rect x="3" y="9" width="6" height="2" fill={palette.shade} />
      <rect x="4" y="9" width="4" height="1" fill={palette.main} />
    </svg>
  );
};

export const PixelStarBurst: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="7" y="1" width="2" height="3" fill="#fde047" />
    <rect x="7" y="12" width="2" height="3" fill="#fde047" />
    <rect x="1" y="7" width="3" height="2" fill="#fde047" />
    <rect x="12" y="7" width="3" height="2" fill="#fde047" />
    <rect x="3" y="3" width="2" height="2" fill="#f59e0b" />
    <rect x="11" y="3" width="2" height="2" fill="#f59e0b" />
    <rect x="3" y="11" width="2" height="2" fill="#f59e0b" />
    <rect x="11" y="11" width="2" height="2" fill="#f59e0b" />
  </svg>
);
