export const direct = !!(
  process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL
);
export const aiAvailable =
  direct ||
  !!process.env.AI_GATEWAY_API_KEY ||
  (process.env.ENABLE_GEMINI_GATEWAY === "true" &&
    !!process.env.VERCEL_OIDC_TOKEN);
