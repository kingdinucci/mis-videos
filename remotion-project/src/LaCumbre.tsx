import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {CAPTIONS, SECTIONS, TIME_SCALE} from './captions';
import {SectionKicker} from './SectionKicker';
import {TypewriterCaption} from './TypewriterCaption';

export const LaCumbre: React.FC = () => {
  const {fps} = useVideoConfig();
  const f = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {/* Video original con su audio intacto */}
      <OffthreadVideo src={staticFile('video.mp4')} />
      {SECTIONS.filter((s) => s.kicker).map((s, i) => {
        const from = f(s.start * TIME_SCALE);
        const dur = f(s.end * TIME_SCALE) - from;
        return (
        <Sequence key={`k${i}`} from={from} durationInFrames={dur} layout="none">
          <SectionKicker text={s.kicker!} durationInFrames={dur} />
        </Sequence>
        );
      })}
      {CAPTIONS.map((c, i) => (
        <Sequence key={i} from={f(c.start)} durationInFrames={f(c.end) - f(c.start)} layout="none">
          <TypewriterCaption text={c.text} highlight={c.highlight} durationInFrames={f(c.end) - f(c.start)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
