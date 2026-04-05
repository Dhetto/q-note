import { supabase } from "../config/supabaseClient.js";

export const functionsController = {
  async invoke(request, response) {
    try {
      const { name, body = null } = request.body || {};

      if (!name || typeof name !== "string") {
        return response.status(400).json({
          success: false,
          data: null,
          error: "name is required and must be a string.",
        });
      }

      const { data, error } = await supabase.functions.invoke(name, { body });

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(500).json({
          success: false,
          data: null,
          error: error.message || "Function invocation failed",
        });
      }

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
