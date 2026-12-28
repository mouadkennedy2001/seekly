import type { RequestHandler } from "express";
import helmet from "helmet";
import { config } from "../config.js";

const baseHelmet = helmet({
  contentSecurityPolicy: false, // custom CSP below (external search thumbnails + self-hosted fonts)
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: "no-referrer" },
  frameguard: { action: "deny" },
  hsts: config.isProd
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
});

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // GSAP + React inline style attributes
  "font-src 'self'",
  "img-src 'self' https: data: blob:",
  "media-src 'self' https:",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(config.isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

export const securityHeaders: RequestHandler = (req, res, next) => {
  baseHelmet(req, res, (err) => {
    if (err) return next(err);
    res.setHeader("Content-Security-Policy", cspDirectives);
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"
    );
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    next();
  });
};
