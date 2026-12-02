import React from 'react';

export default function SegurosFlyTvBackground() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#f4f7fb',
        backgroundImage:
          'radial-gradient(circle at 15% 10%, rgba(248, 177, 51, 0.12), transparent 45%), radial-gradient(circle at 85% 90%, rgba(18, 53, 80, 0.08), transparent 50%)',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}