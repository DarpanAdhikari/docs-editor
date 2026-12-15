import Image from "@tiptap/extension-image";

export type ImageAlign = "left" | "center" | "right";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    imageAlign: {
      setImageAlign: (align: ImageAlign) => ReturnType;
    };
  }
}

/**
 * Image node that keeps the chart/drawing metadata used by the editors in the
 * document. Images inserted from uploads, URLs, charts and drawings all share
 * one node type, which simplifies exports and resizing.
 */
export const MeroImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "center",
        parseHTML: (element) => {
          const value = element.getAttribute("data-align");
          return value === "left" || value === "right" ? value : "center";
        },
        renderHTML: (attributes) => ({
          "data-align": attributes.align ?? "center",
        }),
      },
      chart: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-chart"),
        renderHTML: (attributes) =>
          attributes.chart ? { "data-chart": String(attributes.chart) } : {},
      },
      drawing: {
        default: false,
        parseHTML: (element) => element.getAttribute("data-drawing") === "true",
        renderHTML: (attributes) => (attributes.drawing ? { "data-drawing": "true" } : {}),
      },
    };
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setImageAlign:
        (align: ImageAlign) =>
        ({ commands }) =>
          commands.updateAttributes("image", { align }),
    };
  },
});
