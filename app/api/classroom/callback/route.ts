import { protect, Problem } from "@/lib/auth";
import { api, callback, exchange, scopes, seal } from "@/lib/google";
import { db } from "@/lib/db";
import { sync } from "@/lib/sync";
export const maxDuration = 300;
export const GET = protect(async (r, userId) => {
  const p = r.nextUrl.searchParams,
    c = await db.classroomConnection.findUnique({ where: { userId } });
  if (
    !c?.state ||
    !c.verifier ||
    c.state !== p.get("state") ||
    !c.expires ||
    c.expires < new Date()
  )
    throw new Problem("Invalid or expired request");
  const taken = await db.classroomConnection.updateMany({
    where: { userId, state: c.state },
    data: { state: null, verifier: null },
  });
  if (!taken.count) throw new Problem("Request already used");
  let result = "denied";
  try {
    const code = p.get("code");
    if (!code) throw new Problem("Consent declined");
    const t = await exchange({
      code,
      code_verifier: c.verifier,
      redirect_uri: callback(),
      grant_type: "authorization_code",
    });
    if (
      !t.refresh_token ||
      !scopes.every((s) => t.scope.split(" ").includes(s))
    )
      throw new Problem("Missing permission");
    const profile = await api(
      "https://openidconnect.googleapis.com/v1/userinfo",
      t.access_token,
    );
    if (
      !profile.sub ||
      profile.sub !==
        (await db.account.findUnique({ where: { userId } }))?.subject
    )
      result = "account";
    else {
      await db.classroomConnection.update({
        where: { userId, expires: c.expires },
        data: {
          token: seal(t.refresh_token, userId),
          expires: null,
          lease: null,
          status: "Connected",
        },
      });
      result = "connected";
      await sync(userId);
    }
  } catch {
    if (result === "connected") result = "retry";
  }
  return Response.redirect(
    new URL("/?classroom=" + result, process.env.AUTH_URL),
  );
});
