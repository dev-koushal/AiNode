import { useContext } from "react";
import { UploadContext } from "@/components/upload-context";

export function useUploads() {
  const context = useContext(UploadContext);
  if (!context) throw new Error("useUploads must be used within UploadProvider.");
  return context;
}
