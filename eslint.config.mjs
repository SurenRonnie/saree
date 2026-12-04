import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // React Three Fiber: geometry buffers / textures are mutated imperatively inside useFrame
  // and particles are seeded once with Math.random — idiomatic R3F, not React state.
  {
    files: ["src/components/three/**", "src/components/home/HeroCanvas.js", "src/components/layout/IntroCurtain.js"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
