// Render settings for `npx remotion render` and `npx remotion studio`.
// https://www.remotion.dev/docs/config
import { Config } from '@remotion/cli/config';

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
// Instagram Reels: H.264 in MP4, yuv420p
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
// standard TV-range colours with bt709 tags: what phones and Instagram expect
Config.setColorSpace('bt709');
Config.setCrf(18);
// a silent sound track, so the music added later in Instagram attaches cleanly
Config.setEnforceAudioTrack(true);
