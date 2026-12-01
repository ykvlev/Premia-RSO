import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const SENTRY = "https://browser.sentry-cdn.com";
const YM = "https://mc.yandex.ru https://mc.yandex.com";
const VK = "https://unpkg.com https://id.vk.com https://vk.com";

/**
 * Content-Security-Policy. Осознанные послабления:
 *  - style-src 'unsafe-inline' — в проекте много инлайновых style={{}} + стили Next.
 *  - script-src 'unsafe-inline' — Next инжектит инлайновые скрипты гидрации/стриминга
 *    (без nonce-инфраструктуры это необходимо).
 *  - 'unsafe-eval' — только в dev (HMR Turbopack); в проде НЕ добавляется.
 */
const csp = [
  `default-src 'self'`,
  `base-uri 'self'`,
  `object-src 'none'`,
  `frame-ancestors 'none'`,
  `form-action 'self'`,
  `img-src 'self' data: blob: ${YM} ${VK}`,
  `font-src 'self' data:`,
  `style-src 'self' 'unsafe-inline'`,
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${SENTRY} ${YM} ${VK}`,
  `connect-src 'self' https://*.sentry.io ${YM} ${VK}`,
  `frame-src 'self' ${VK}`,
  `worker-src 'self' blob:`,
  `upgrade-insecure-requests`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  experimental: {
    // Заявки отправляются через Server Action и могут содержать вложения до 10 МБ
    // на файл (см. lib/upload-config.ts). По умолчанию Next ограничивает тело
    // Server Action 1 МБ — из-за этого отправка заявки с PDF падала «Ошибкой сети».
    // Держим запас над максимальным файлом (несколько вложений + поля формы).
    serverActions: { bodySizeLimit: "25mb" },
    // proxy.ts перехватывает все запросы, включая /apply, и у него свой лимит
    // тела — по умолчанию 10 МБ. Тело сверх него молча обрезается (без 413),
    // multipart-парсер падает, и клиент видит только «Ошибку сети». Поэтому
    // лимит proxy должен быть выше bodySizeLimit Server Action.
    proxyClientMaxBodySize: "30mb",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
