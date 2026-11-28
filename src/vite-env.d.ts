/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Your own Anthropic API key. Optional; enables the "AI polish" switch. */
  readonly VITE_ANTHROPIC_API_KEY?: string;
  /** Optional Claude model id for AI polish. Defaults to claude-haiku-5-5. */
  readonly VITE_ANTHROPIC_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
