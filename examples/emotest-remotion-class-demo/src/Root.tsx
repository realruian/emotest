import {Composition} from "remotion";
import {EMOTEST_LAUNCH_DURATION, EmotestLaunch} from "./EmotestLaunch";

export const FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1440;
export const DURATION_IN_FRAMES = EMOTEST_LAUNCH_DURATION;

export const RemotionRoot = () => {
  return (
    <Composition
      id="emotest-launch"
      component={EmotestLaunch}
      durationInFrames={DURATION_IN_FRAMES}
      fps={FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  );
};
