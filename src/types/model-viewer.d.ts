import type React from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          poster?: string;
          alt?: string;
          "camera-controls"?: boolean;
          "auto-rotate"?: boolean;
          "tone-mapping"?: string;
          "environment-image"?: string;
          "shadow-intensity"?: string;
          exposure?: string;
          "camera-orbit"?: string;
          "camera-target"?: string;
          "interaction-prompt"?: string;
          ar?: boolean;
        },
        HTMLElement
      >;
    }
  }
}

export {};
