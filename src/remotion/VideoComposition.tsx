import React from "react";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { ProjectFile } from "../core/schema";
import { TEMPLATES } from "./templates";

export interface VideoProps {
  project: ProjectFile;
}

/** Sahne JSON'unu Remotion kompozisyonuna aktarır: sahneler, seslendirme, efekt ve müzik. */
export const VideoComposition: React.FC<VideoProps> = ({ project }) => {
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const { settings, scenes } = project;
  const Template = TEMPLATES[settings.template];
  const musicBase = settings.music.volume;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {scenes.map((scene, i) => {
        const from = Math.round(scene.startSec * fps);
        const frames = Math.max(1, Math.round(scene.endSec * fps) - from);
        return (
          <Sequence key={scene.id} from={from} durationInFrames={frames} name={`${scene.id} ${scene.title}`}>
            <Template scene={scene} settings={settings} frames={frames} fps={fps} width={width} height={height} index={i} total={scenes.length} />
            {scene.voiceFile ? (
              <Sequence from={Math.round(scene.voiceOffsetSec * fps)}>
                <Html5Audio src={staticFile(scene.voiceFile)} />
              </Sequence>
            ) : null}
            {scene.sfxFile ? <Html5Audio src={staticFile(scene.sfxFile)} volume={0.5} /> : null}
          </Sequence>
        );
      })}
      {settings.music.enabled && settings.music.file ? (
        <Html5Audio
          src={staticFile(settings.music.file)}
          loop
          volume={(f) => musicBase * Math.min(1, f / (fps * 1.5)) * Math.min(1, Math.max(0, (durationInFrames - f) / (fps * 2)))}
        />
      ) : null}
    </AbsoluteFill>
  );
};
