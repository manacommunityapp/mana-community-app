import path from "node:path";
import { defineConfig, loadEnv, type Plugin, type PluginOption, type UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { PortalId } from "@manacommunityapp/types";

const PORTAL_IDS: Record<PortalId, PortalId> = {
  resident: "resident",
  "community-admin": "community-admin",
  "super-admin": "super-admin",
  vendor: "vendor",
  sports: "sports",
  healthcare: "healthcare",
  "service-provider": "service-provider",
  operations: "operations",
};

export interface ManaViteConfigOptions {
  /** Portal that owns this app. Stamped on the dev API headers and build metadata. */
  portal: PortalId;
  /** Directory that contains the portal's package.json (defaults to process.cwd()). */
  rootDir?: string;
  /** Extra Vite plugins merged after the shared ones. */
  plugins?: PluginOption[];
  /** Additional dev-server proxy targets, merged over /api and /ws. */
  proxy?: Record<string, string | { target: string; changeOrigin?: boolean; ws?: boolean; rewrite?: (p: string) => string }>;
}

/**
 * Creates the standard Vite config for a Mana portal:
 * React, Tailwind v4, CSP headers, `/api` + `/ws` proxy to
 * the shared backend, build metadata and the portal identity header.
 */
export function createManaViteConfig(options: ManaViteConfigOptions) {
  const rootDir = options.rootDir ?? process.cwd();
  const portal = PORTAL_IDS[options.portal];

  const csp = (dev: boolean) =>
    `default-src 'self'; script-src 'self'${dev ? " 'unsafe-inline'" : ""}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; connect-src 'self' https: wss: ws:; object-src 'none'; base-uri 'self'; form-action 'self';`;

  const securityHeaders = (dev: boolean) => ({
    "Content-Security-Policy": csp(dev),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(self), payment=(self)",
  });

  const cspMeta = (): Plugin => ({
    name: "mana-csp-meta",
    transformIndexHtml: (_html, ctx) => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: csp(Boolean(ctx.server)) },
        injectTo: "head-prepend",
      },
    ],
  });

  const sharedPlugins: PluginOption[] = [
    cspMeta(),
    react(),
    tailwindcss(),
    {
      name: "mana-portal-meta",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify(
            {
              portal,
              version: process.env.npm_package_version ?? "0.0.0",
              branch: process.env.GITHUB_REF_NAME ?? "local",
              commit: process.env.GITHUB_SHA ?? "unknown",
              buildTime: new Date().toISOString(),
            },
            null,
            2,
          ),
        });
      },
    },
    ...(options.plugins ?? []),
  ];

  return defineConfig(({ mode }): UserConfig => {
    const env = loadEnv(mode, rootDir, "");
    const proxyTarget = env.VITE_PROXY_TARGET || "http://localhost:8080";

    return {
      resolve: {
        alias: {
          "@": path.resolve(rootDir, "./src"),
        },
      },
      define: {
        __MANA_PORTAL__: JSON.stringify(portal),
      },
      plugins: sharedPlugins,
      server: {
        headers: {
          ...securityHeaders(mode === "development"),
          "X-Mana-Portal": portal,
        },
        proxy: {
          "/api": {
            target: proxyTarget,
            changeOrigin: true,
          },
          "/ws": {
            target: proxyTarget,
            changeOrigin: true,
            ws: true,
          },
          ...(options.proxy ?? {}),
        },
      },
      preview: {
        headers: securityHeaders(false),
      },
    };
  });
}

export default createManaViteConfig;
