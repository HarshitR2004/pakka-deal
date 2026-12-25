import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The FastAPI server will serve the built files, so export plain HTML, CSS and JS to out/.
  output: "export",
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
