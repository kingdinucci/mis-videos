import {Composition} from 'remotion';
import {LaCumbre} from './LaCumbre';

// public/video.mp4 = original ralentizado a 60 s: 1920x1080, 30 fps, 1800 frames
export const RemotionRoot: React.FC = () => (
  <Composition
    id="LaCumbre"
    component={LaCumbre}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1800}
  />
);
