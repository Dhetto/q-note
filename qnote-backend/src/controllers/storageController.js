import { supabase } from "../config/supabaseClient.js";

export const storageController = {
  async upload(request, response) {
    try {
      const { bucket, path, contentBase64, contentType, upsert = false } = request.body || {};

      if (!bucket || !path || !contentBase64) {
        return response.status(400).json({
          success: false,
          data: null,
          error: "bucket, path, and contentBase64 are required.",
        });
      }

      const bytes = Buffer.from(contentBase64, "base64");
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, bytes, {
          contentType,
          upsert,
        });

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(500).json({
          success: false,
          data: null,
          error: error.message || "Upload failed",
        });
      }

      return response.json({ success: true, data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({
        success: false,
        data: null,
        error: error?.message || String(error),
      });
    }
  },

  async remove(request, response) {
    try {
      const { bucket, paths = [] } = request.body || {};

      if (!bucket || !Array.isArray(paths)) {
        return response.status(400).json({
          success: false,
          data: null,
          error: "bucket and paths are required.",
        });
      }

      const { data, error } = await supabase.storage.from(bucket).remove(paths);

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(500).json({
          success: false,
          data: null,
          error: error.message || "Remove failed",
        });
      }

      return response.json({ success: true, data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({
        success: false,
        data: null,
        error: error?.message || String(error),
      });
    }
  },

  async publicUrl(request, response) {
    try {
      const bucket = request.query.bucket;
      const path = request.query.path;

      if (!bucket || !path) {
        return response.status(400).json({
          success: false,
          data: null,
          error: "bucket and path are required.",
        });
      }

      const { data } = supabase.storage.from(String(bucket)).getPublicUrl(String(path));

      return response.json({
        success: true,
        data,
        error: null,
      });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({
        success: false,
        data: null,
        error: error?.message || String(error),
      });
    }
  },
};
