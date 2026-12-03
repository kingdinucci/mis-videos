import {Composition} from 'remotion';
import {LaCumbre} from './LaCumbre';

// Coincide exactamente con video.mp4: 1920x1080, 30 fps, 1709 frames (56.97 s)
export const RemotionRoot: React.FC = () => (
  <Composition
    id="LaCumbre"
    component={LaCumbre}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1709}
  />
);
