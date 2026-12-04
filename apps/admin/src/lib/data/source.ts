import "server-only";
import { env } from "@/lib/env";
import { liveSource } from "./live";
import { mockSource } from "./mock";
import type { AdminDataSource } from "./types";

export function dataSource(): AdminDataSource {
  return env().DATA_MODE === "live" ? liveSource : mockSource;
}
