import type { Metadata } from "next";
import { Workspace } from "@/components/workspace/workspace";

export const metadata: Metadata = { title: "Corps en 3D" };

export default function AnatomyPage() {
  return <Workspace />;
}
