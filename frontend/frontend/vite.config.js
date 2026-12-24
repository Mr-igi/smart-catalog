// Proxy prosleđuje /api na backend, pa nema CORS problema u razvoju.
export default {
  esbuild: { jsx: "automatic" },
  server: { proxy: { "/api": "http://localhost:3001" } },
};
