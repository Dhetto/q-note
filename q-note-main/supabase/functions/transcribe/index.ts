import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get API key from environment
    const ELEVEN_API_KEY = Deno.env.get("ELEVEN_API_KEY");
    if (!ELEVEN_API_KEY) {
      throw new Error("ELEVEN_API_KEY not configured");
    }

    // Get audio file from form data
    const formData = await req.formData();
    const audioFile = formData.get("audio");

    if (!audioFile || !(audioFile instanceof File)) {
      throw new Error("No audio file provided");
    }

    console.log(`Transcribing audio: ${audioFile.name}, type: ${audioFile.type}, size: ${audioFile.size}`);

    // Convert audioFile into a safe format for ElevenLabs + Deno
    const arrayBuffer = await audioFile.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    const fixedFile = new File([bytes], audioFile.name ?? "audio.webm", { type: audioFile.type ?? "audio/webm" });

    const elevenLabsFormData = new FormData();
    elevenLabsFormData.append("file", fixedFile);
    elevenLabsFormData.append("model_id", "scribe_v2");
    elevenLabsFormData.append("language", "id"); // Bahasa Indonesia

    // Send to ElevenLabs Speech-to-Text API
    const response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: {
        "xi-api-key": ELEVEN_API_KEY,
      },
      body: elevenLabsFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs API error:", response.status, errorText);
      throw new Error(`ElevenLabs API error: ${response.status}`);
    }

    const result = await response.json();
    console.log("Transcription successful:", result.text?.substring(0, 50));

    return new Response(JSON.stringify({ text: result.text }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Transcription error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
        details: "Failed to transcribe audio",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});
