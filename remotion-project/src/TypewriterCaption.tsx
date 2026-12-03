import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
// Google Font Inter 800 empaquetada localmente (no depende de la red al renderizar)
import '@fontsource/inter/latin-800.css';
import '@fontsource/inter/latin-ext-800.css';

const fontFamily = "'Inter', sans-serif";

const COLOR_TEXT = '#FFFFFF';
const COLOR_HIGHLIGHT = '#E50914';
const TEXT_SHADOW = '0 4px 16px rgba(0,0,0,0.85)';
const CHARS_PER_SECOND = 32; // máquina de escribir rápida
const FADE_OUT_FRAMES = 6;
const CURSOR_BLINK_FRAMES = 16;

const clean = (w: string) => w.replace(/[.,;:!?¡¿]/g, '');

type Props = {
  text: string;
  highlight: string | null;
  durationInFrames: number;
};

export const TypewriterCaption: React.FC<Props> = ({text, highlight, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();

  // Nunca dedicar más del 45% de la frase a escribir
  const typingFrames = Math.min((text.length / CHARS_PER_SECOND) * fps, durationInFrames * 0.45);
  const visibleChars = Math.floor(
    interpolate(frame, [0, typingFrames], [0, text.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const isTyping = visibleChars < text.length;

  const opacity = interpolate(
    frame,
    [durationInFrames - FADE_OUT_FRAMES, durationInFrames],
    [1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  // Cursor sólido mientras escribe; parpadea al terminar
  const cursorVisible = isTyping || Math.floor(frame / (CURSOR_BLINK_FRAMES / 2)) % 2 === 0;

  // 5% del ancho (96px en 1920); se reduce sólo si la frase no cabe en una línea
  const fullFit = (width * 0.88) / (text.length * 0.6 + 1);
  const fontSize = Math.round(Math.min(width * 0.05, fullFit));
  const words = text.split(' ');
  let consumed = 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: '75%',
        transform: 'translateY(-50%)',
        display: 'flex',
        justifyContent: 'center',
        padding: '0 4%',
        opacity,
      }}
    >
      <div
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.25,
          color: COLOR_TEXT,
          textShadow: TEXT_SHADOW,
          letterSpacing: '-0.01em',
          whiteSpace: 'pre',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'nowrap',
          justifyContent: 'center',
        }}
      >
        {words.map((word, i) => {
          const start = consumed;
          consumed += word.length + 1; // +1 espacio
          const shown = word.slice(0, Math.max(0, visibleChars - start));
          if (shown.length === 0) return null;
          const isKey = highlight === null || clean(word) === highlight;
          const space = i < words.length - 1 && visibleChars > start + word.length ? ' ' : '';
          if (!isKey) {
            return (
              <span key={i}>
                {shown}
                {space}
              </span>
            );
          }
          // Separa la puntuación final para dejarla fuera de la caja
          const core = shown.replace(/[.,;:!?]+$/, '');
          const trailing = shown.slice(core.length);
          return (
            <span key={i}>
              <span
                style={{
                  backgroundColor: COLOR_HIGHLIGHT,
                  color: COLOR_TEXT,
                  borderRadius: '12px',
                  padding: '2px 14px',
                  textShadow: 'none',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.45)',
                  display: 'inline-block',
                }}
              >
                {core}
              </span>
              {trailing}
              {space}
            </span>
          );
        })}
        <span
          style={{
            display: 'inline-block',
            width: Math.max(4, Math.round(fontSize * 0.07)),
            height: fontSize * 1.05,
            marginLeft: Math.round(fontSize * 0.08),
            backgroundColor: COLOR_TEXT,
            boxShadow: TEXT_SHADOW,
            opacity: cursorVisible ? 1 : 0,
          }}
        />
      </div>
    </div>
  );
};
