import React from "react";
import { Composition } from "remotion";
import { ProjectFileSchema } from "../core/schema";
import { defaultProject } from "./defaultProps";
import { VideoComposition, type VideoProps } from "./VideoComposition";
import { z } from "zod";

export const COMPOSITION_ID = "VideoFactory";

const propsSchema = z.object({ project: ProjectFileSchema });

export const Root: React.FC = () => (
  <Composition
    id={COMPOSITION_ID}
    component={VideoComposition}
    schema={propsSchema}
    defaultProps={{ project: defaultProject } satisfies VideoProps}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={90}
    calculateMetadata={({ props }: { props: VideoProps }) => {
      const p = props.project;
      const total = p.scenes.at(-1)?.endSec ?? 1;
      return {
        durationInFrames: Math.max(1, Math.round(total * p.settings.fps)),
        fps: p.settings.fps,
        width: p.settings.width,
        height: p.settings.height,
      };
    }}
  />
);
