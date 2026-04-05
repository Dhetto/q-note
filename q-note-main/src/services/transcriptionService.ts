import { apiPost } from "@/lib/apiClient";
import { failureResponse, successResponse } from "@/services/serviceResponse";

export class TranscriptionService {
  async transcribe(audioBlob: Blob) {
    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(arrayBuffer);
      for (const byte of bytes) binary += String.fromCharCode(byte);

      const result = await apiPost("/functions/invoke", {
        name: "transcribe",
        body: {
          audio: {
            filename: "recording.webm",
            contentType: audioBlob.type || "application/octet-stream",
            contentBase64: btoa(binary),
          },
        },
      });

      if (!result.success) {
        return failureResponse(result.error || "Transcription failed");
      }

      if (!result.data || !(result.data as { text?: string }).text) {
        return failureResponse("No transcription text returned");
      }

      return successResponse((result.data as { text: string }).text);
    } catch (error) {
      return failureResponse(error);
    }
  }

  isAvailable() {
    return successResponse(true);
  }
}
