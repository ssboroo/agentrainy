import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Static incremental cache (no R2 bucket required). Swap in an R2/KV cache later if ISR is needed.
export default defineCloudflareConfig();
