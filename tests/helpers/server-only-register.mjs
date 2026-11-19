import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, options, next) {
    // These Node tests execute server code without Next's RSC module loader.
    if (specifier === "server-only") return { url: "data:text/javascript,export{}", shortCircuit: true };
    return next(specifier, options);
  },
});
