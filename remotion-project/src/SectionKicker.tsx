import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

const FADE = 8;

// Rótulo de sección: pequeño, en mayúsculas, sobre la frase principal
export const SectionKicker: React.FC<{text: string; durationInFrames: number}> = ({
  text,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const {width} = useVideoConfig();
  const fontSize = Math.round(width * 0.02); // 38px en 1920
  const opacity = interpolate(
    frame,
    [0, FADE, durationInFrames - FADE, durationInFrames],
    [0, 1, 1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const lift = interpolate(frame, [0, FADE], [12, 0], {extrapolateRight: 'clamp'});

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: `calc(75% - ${Math.round(width * 0.062)}px)`,
        transform: `translateY(calc(-50% + ${lift}px))`,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: Math.round(fontSize * 0.5),
        opacity,
        fontFamily: "'Inter', sans-serif",
        fontWeight: 800,
        fontSize,
        letterSpacing: '0.18em',
        color: '#FFFFFF',
        textShadow: '0 2px 10px rgba(0,0,0,0.9)',
      }}
    >
      <span style={{width: fontSize * 1.2, height: 4, background: '#E50914', borderRadius: 2}} />
      <span>{text}</span>
      <span style={{width: fontSize * 1.2, height: 4, background: '#E50914', borderRadius: 2}} />
    </div>
  );
};
