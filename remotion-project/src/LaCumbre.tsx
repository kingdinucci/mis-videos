import React from 'react';
import {AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CAPTIONS, SECTIONS, toOutput} from './captions';
import {SectionKicker} from './SectionKicker';
import {TypewriterCaption} from './TypewriterCaption';

export const LaCumbre: React.FC = () => {
  const {fps, durationInFrames} = useVideoConfig();
  const frame = useCurrentFrame();
  const f = (s: number) => Math.round(s * fps);
  // Fundido final a negro (el audio tiene el mismo fundido en public/video.mp4)
  const fadeOut = interpolate(frame, [durationInFrames - f(2.5), durationInFrames - 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {/* Video original con su audio intacto */}
      <OffthreadVideo src={staticFile('video.mp4')} />
      {SECTIONS.filter((s) => s.kicker).map((s, i) => {
        const from = f(toOutput(s.start));
        const dur = f(toOutput(s.end)) - from;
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
      <AbsoluteFill style={{backgroundColor: 'black', opacity: fadeOut}} />
    </AbsoluteFill>
  );
};
