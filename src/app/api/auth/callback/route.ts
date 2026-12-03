import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, encodeSession, sessionCookieOptions } from "@/lib/session";

const STATE_COOKIE = "djc_oauth_state";

type DiscordToken = {
  access_token?: string;
  token_type?: string;
};

type DiscordUser = {
  id?: string;
  username?: string;
  global_name?: string | null;
  avatar?: string | null;
};

type DiscordGuild = {
  id?: string;
};

function fail(request: Request, code: string) {
  return NextResponse.redirect(new URL(`/?erro=${code}`, request.url), 303);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const expectedState = store.get(STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return fail(request, "oauth_estado");
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return fail(request, "discord_nao_configurado");
  }

  const redirectUri =
    process.env.DISCORD_REDIRECT_URI ?? new URL("/api/auth/callback", request.url).toString();

  let token: DiscordToken;
  try {
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
      cache: "no-store",
    });

    if (!tokenResponse.ok) return fail(request, "oauth_token");
    token = (await tokenResponse.json()) as DiscordToken;
  } catch {
    return fail(request, "oauth_token");
  }

  if (!token.access_token) return fail(request, "oauth_token");

  let user: DiscordUser;
  try {
    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    });
    if (!userResponse.ok) return fail(request, "oauth_perfil");
    user = (await userResponse.json()) as DiscordUser;
  } catch {
    return fail(request, "oauth_perfil");
  }

  if (!user.id) return fail(request, "oauth_perfil");

  const requiredGuild = process.env.DISCORD_GUILD_ID;
  if (requiredGuild) {
    try {
      const guildsResponse = await fetch("https://discord.com/api/users/@me/guilds", {
        headers: { Authorization: `Bearer ${token.access_token}` },
        cache: "no-store",
      });
      const guilds = (await guildsResponse.json()) as DiscordGuild[];
      if (!Array.isArray(guilds) || !guilds.some((guild) => guild.id === requiredGuild)) {
        return fail(request, "servidor");
      }
    } catch {
      return fail(request, "servidor");
    }
  }

  const displayName = user.global_name || user.username || "Treinador";
  const avatar = user.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
    : undefined;

  const response = NextResponse.redirect(new URL("/app", request.url), 303);
  response.cookies.set(
    COOKIE_NAME,
    encodeSession({ id: user.id, name: displayName, avatar, demo: false }),
    sessionCookieOptions(),
  );
  response.cookies.delete(STATE_COOKIE);
  return response;
}
