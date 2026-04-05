import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.");
}

function getProjectRefFromUrl(url) {
  try {
    return new URL(url).hostname.split(".")[0] || null;
  } catch {
    return null;
  }
}

function getProjectRefFromJwt(token) {
  try {
    const [, payload] = token.split(".");
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")).ref || null;
  } catch {
    return null;
  }
}

const urlProjectRef = getProjectRefFromUrl(SUPABASE_URL);
const keyProjectRef = getProjectRefFromJwt(SUPABASE_SERVICE_ROLE_KEY);

if (!urlProjectRef) {
  throw new Error("Invalid SUPABASE_URL format. Expected https://<project-ref>.supabase.co");
}

if (keyProjectRef && urlProjectRef !== keyProjectRef) {
  throw new Error(
    `Supabase configuration mismatch: SUPABASE_URL project ref "${urlProjectRef}" does not match SUPABASE_SERVICE_ROLE_KEY ref "${keyProjectRef}".`,
  );
}

export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

export const supabase = supabaseAdmin;
