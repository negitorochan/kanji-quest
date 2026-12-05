import { defineConfig } from "cf/config";

// 漢字クエスト（Phase 1：家族限定公開・推測されにくいURL）Cloudflare Workers Static Assets 設定
export default defineConfig({
  worker: {
    name: "kanji-quest-k8m4p9",
    compatibilityDate: "2026-12-06",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "none"
    },
    observability: {
      enabled: true,
      logs: {
        enabled: true
      },
      traces: {
        enabled: true
      }
    }
  }
});
