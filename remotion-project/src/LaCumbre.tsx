import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {CAPTIONS} from './captions';
import {TypewriterCaption} from './TypewriterCaption';

export const LaCumbre: React.FC = () => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {/* Video original con su audio intacto */}
      <OffthreadVideo src={staticFile('video.mp4')} />
      {CAPTIONS.map((c, i) => {
        const from = Math.round(c.start * fps);
        const duration = Math.round(c.end * fps) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={duration} layout="none">
            <TypewriterCaption text={c.text} highlight={c.highlight} durationInFrames={duration} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
