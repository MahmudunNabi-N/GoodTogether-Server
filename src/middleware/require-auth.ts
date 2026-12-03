import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";

const jwks = createRemoteJWKSet(
  new URL(`${env.betterAuthUrl}/api/auth/jwks`),
);

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = req.headers.authorization;
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    res.status(401).json({ success: false, message: "Please sign in to continue." });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.betterAuthUrl,
      audience: env.betterAuthUrl,
    });

    if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
      res.status(401).json({ success: false, message: "The access token is missing required user information." });
      return;
    }

    req.authUser = {
      id: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : undefined,
      image: typeof payload.image === "string" ? payload.image : null,
    };
    next();
  } catch {
    res.status(401).json({ success: false, message: "Your session has expired. Please sign in again." });
  }
}
