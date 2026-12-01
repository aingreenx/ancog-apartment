import type { MetadataRoute } from "next";
import { robotsTxt } from "@/lib/demo";

export default function robots(): MetadataRoute.Robots {
  return robotsTxt();
}
