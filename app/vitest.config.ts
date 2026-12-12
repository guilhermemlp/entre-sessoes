import { defineConfig } from "vitest/config";

// Os testes usam os mesmos atalhos de importação do app (@/...).
export default defineConfig({ resolve: { tsconfigPaths: true } });
