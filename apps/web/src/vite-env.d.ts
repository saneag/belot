/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_DEV_TOOLS_PASSWORD?: string;
  readonly VITE_APP_COMMIT?: string;
  readonly VITE_APP_BUILT_AT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
