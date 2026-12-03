import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {CAPTIONS, SECTIONS} from './captions';
import {SectionKicker} from './SectionKicker';
import {TypewriterCaption} from './TypewriterCaption';

export const LaCumbre: React.FC = () => {
  const {fps} = useVideoConfig();
  const f = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {/* Video original con su audio intacto */}
      <OffthreadVideo src={staticFile('video.mp4')} />
      {SECTIONS.filter((s) => s.kicker).map((s, i) => (
        <Sequence key={`k${i}`} from={f(s.start)} durationInFrames={f(s.end) - f(s.start)} layout="none">
          <SectionKicker text={s.kicker!} durationInFrames={f(s.end) - f(s.start)} />
        </Sequence>
      ))}
      {CAPTIONS.map((c, i) => (
        <Sequence key={i} from={f(c.start)} durationInFrames={f(c.end) - f(c.start)} layout="none">
          <TypewriterCaption text={c.text} highlight={c.highlight} durationInFrames={f(c.end) - f(c.start)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
