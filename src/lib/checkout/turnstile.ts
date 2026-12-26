export async function verifyTurnstileToken({
  token,
  secretKey,
  remoteIp,
  fetchImpl = fetch,
}: {
  token: string | undefined;
  secretKey: string;
  remoteIp?: string | null;
  fetchImpl?: typeof fetch;
}): Promise<{ ok: boolean; error?: string }> {
  const trimmed = token?.trim();
  if (!trimmed) {
    return { ok: false, error: "Please complete the verification check before placing your order." };
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: trimmed,
    });
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    const response = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!response.ok) {
      return { ok: false, error: "Verification service is unavailable. Please try again." };
    }

    const result = (await response.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };
    if (!result.success) {
      if (Array.isArray(result["error-codes"]) && result["error-codes"].length > 0) {
        console.error("Turnstile verification rejected:", result["error-codes"].join(", "));
      }
      return { ok: false, error: "Verification check failed. Please retry and submit again." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Could not verify your request. Please try again." };
  }
}
