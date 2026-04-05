import { apiPost } from "@/lib/apiClient";
import { failureResponse, successResponse, wrapServiceCall } from "@/services/serviceResponse";

export const storageService = {
  async uploadFile(
    bucket: string,
    path: string,
    file: Blob | File | Uint8Array,
    options?: Record<string, unknown>,
  ) {
    const contentBase64 = await (async () => {
      if (file instanceof Uint8Array) {
        let binary = "";
        for (const byte of file) binary += String.fromCharCode(byte);
        return btoa(binary);
      }

      const arrayBuffer = await file.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(arrayBuffer);
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    })();

    return apiPost("/storage/upload", {
      bucket,
      path,
      contentBase64,
      contentType: (options?.contentType as string) || (file instanceof Blob ? file.type : undefined),
      upsert: Boolean(options?.upsert),
    });
  },

  getPublicUrl(bucket: string, path: string) {
    try {
      const apiBase = import.meta.env.VITE_API_URL ?? "/api";
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
      const trimmedPath = String(path).replace(/^\/+/, "");
      return successResponse({
        publicUrl: supabaseUrl
          ? `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${encodeURIComponent(bucket)}/${trimmedPath}`
          : `${apiBase}/storage/public-url?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(path)}`,
      });
    } catch (error) {
      return failureResponse(error);
    }
  },

  async removeFiles(bucket: string, paths: string[]) {
    return apiPost("/storage/remove", { bucket, paths });
  },
};
