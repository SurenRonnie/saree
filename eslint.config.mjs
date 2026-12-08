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
  // Admin panel (ported from the PremiumShopy admin): list/editor state is re-synced from server props
  // after router.refresh() and server pages compute IST date buckets — intentional, not render bugs.
  {
    files: ["src/components/admin/**", "src/app/admin/**", "src/components/ai/**"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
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
