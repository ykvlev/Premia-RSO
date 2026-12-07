import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { getDownloadUrl } from "@/lib/storage";
import { LogoutLink } from "@/components/logout-link";

export const metadata: Metadata = { title: "Заявка — кабинет жюри" };
export const dynamic = "force-dynamic";

const F = "var(--font-onest), sans-serif";

type SchemaField = {
  name: string;
  label: string;
  type?: string;
};

/** Служебные ключи payload, которые не показываем как поля номинации. */
const SKIP_KEYS = new Set([
  "consentPersonal",
  "consentTerms",
  "consentNewsletter",
  "howKnew",
]);

/** Ключи, раскрывающие личность, — скрываем при слепой оценке. */
const IDENTITY_RE =
  /fio|name|email|phone|workplace|position|legalentity|organization|author|smi|contact/i;

function text(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(", ");
  return JSON.stringify(value);
}

function humanSize(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: 28 }}>
      <p
        style={{
          color: "#6a6a72",
          fontSize: 11,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "1.2px",
          margin: "0 0 10px",
        }}
      >
        {title}
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <p style={{ color: "#8a8a92", fontSize: 12, margin: "0 0 4px" }}>{label}</p>
      <p
        style={{
          color: "#e8e6e2",
          fontSize: 14.5,
          lineHeight: 1.55,
          margin: 0,
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </p>
    </div>
  );
}

export default async function JuryApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireRole("jury", "admin", "superadmin");
  const isAdmin = session.user.role === "admin" || session.user.role === "superadmin";

  const app = await db.application.findUnique({
    where: { id },
    include: {
      nomination: { select: { title: true, formSchema: true, seasonId: true } },
      attachments: {
        select: { id: true, filename: true, url: true, mime: true, size: true },
      },
    },
  });
  if (!app) notFound();

  // Жюри видит только заявки закреплённых номинаций; админ — все.
  if (!isAdmin) {
    const assigned = await db.juryAssignment.findFirst({
      where: { juryUserId: session.user.id, nominationId: app.nominationId },
      select: { id: true },
    });
    if (!assigned) notFound();
  }

  const me = await db.user.findUnique({
    where: { id: session.user.id },
    select: { permissions: true },
  });
  const pr = (me?.permissions ?? {}) as Record<string, unknown>;
  const perms = isAdmin
    ? { viewContacts: true, blindScoring: false }
    : {
        viewContacts: pr.viewContacts === true,
        blindScoring: pr.blindScoring === true,
      };
  const blind = perms.blindScoring;

  const payload = (app.payload ?? {}) as Record<string, unknown>;
  const schema = (app.nomination.formSchema ?? []) as SchemaField[];
  const schemaNames = new Set(schema.map((f) => f.name));
  const fileNames = new Set(
    schema.filter((f) => f.type === "file").map((f) => f.name),
  );

  const official = schema
    .filter((f) => f.type !== "file" && !SKIP_KEYS.has(f.name))
    .map((f) => ({ label: f.label || f.name, value: text(payload[f.name]) }))
    .filter((f) => f.value && (!blind || !IDENTITY_RE.test(f.label)));

  const extra = Object.entries(payload)
    .filter(
      ([key, value]) =>
        !schemaNames.has(key) &&
        !fileNames.has(key) &&
        !SKIP_KEYS.has(key) &&
        !key.endsWith("File") &&
        text(value).length > 0 &&
        (!blind || !IDENTITY_RE.test(key)),
    )
    .map(([key, value]) => ({ label: key, value: text(value) }));

  const attachments = await Promise.all(
    app.attachments.map(async (f) => ({
      id: f.id,
      filename: f.filename,
      size: humanSize(f.size),
      url: await getDownloadUrl(f.url),
    })),
  );

  const links = (app.links ?? "")
    .split(/\s+/)
    .map((l) => l.trim())
    .filter((l) => /^https?:\/\//i.test(l));

  const title = blind
    ? `Заявка № ${app.id.slice(-6)}`
    : payload.nomineeFio
      ? text(payload.nomineeFio)
      : app.contactFio || app.orgName;

  return (
    <main style={{ flex: 1, minHeight: "100vh", background: "#08080a", fontFamily: F }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 24px",
          borderBottom: "1px solid #2a2a32",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo/logo-white.svg" alt="Российские студенческие отряды" style={{ height: 30, width: "auto" }} />
        <LogoutLink />
      </header>

      <div style={{ maxWidth: 820, margin: "0 auto", padding: "36px 24px 80px" }}>
        <Link
          href="/jury"
          style={{
            color: "#8a8a92",
            fontSize: 13,
            textDecoration: "none",
            display: "inline-block",
            marginBottom: 22,
          }}
        >
          ← Назад к заявкам
        </Link>

        <p
          style={{
            color: "#6a6a72",
            fontSize: 12,
            fontWeight: 500,
            textTransform: "uppercase",
            letterSpacing: "1.2px",
            margin: "0 0 8px",
          }}
        >
          Кабинет жюри · просмотр заявки
        </p>
        <h1 style={{ color: "#f2f0ec", fontSize: 30, fontWeight: 800, margin: "0 0 8px" }}>
          {title}
        </h1>
        <p style={{ color: "#9a9aa4", fontSize: 14, margin: 0 }}>
          {app.nomination.title}
        </p>
        <p style={{ color: "#6a6a72", fontSize: 12.5, margin: "6px 0 0" }}>
          {blind ? "" : `${app.region} · `}подана {app.createdAt.toLocaleDateString("ru-RU")} · №{" "}
          {app.id.slice(-6)}
        </p>

        {!blind && (
          <Section title="Заявитель">
            <Field label="Организация" value={app.orgName} />
            <Field label="Тип заявителя" value={app.participantType} />
            <Field label="ИНН" value={app.inn} />
            <Field label="ОГРН" value={app.ogrn ?? ""} />
            <Field label="Регион" value={app.region} />
            <Field label="Сфера деятельности" value={app.activityField ?? ""} />
            <Field label="Контактное лицо" value={app.contactFio} />
            <Field label="Должность" value={app.position ?? ""} />
            {perms.viewContacts && <Field label="Телефон" value={app.phone} />}
            {perms.viewContacts && <Field label="Email" value={app.email} />}
          </Section>
        )}

        {(official.length > 0 || extra.length > 0) && (
          <Section title="Поля номинации">
            {official.map((f, i) => (
              <Field key={`o-${i}`} label={f.label} value={f.value} />
            ))}
            {extra.map((f, i) => (
              <Field key={`e-${i}`} label={f.label} value={f.value} />
            ))}
          </Section>
        )}

        {!blind && links.length > 0 && (
          <Section title="Ссылки">
            {links.map((l, i) => (
              <a
                key={i}
                href={l}
                target="_blank"
                rel="noreferrer"
                style={{ color: "#7a86ff", fontSize: 13.5, textDecoration: "underline", overflowWrap: "anywhere" }}
              >
                {l}
              </a>
            ))}
          </Section>
        )}

        {!blind && attachments.length > 0 && (
          <Section title="Вложения">
            {attachments.map((f) => (
              <a
                key={f.id}
                href={f.url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "11px 14px",
                  background: "#121216",
                  border: "1px solid #2a2a32",
                  borderRadius: 8,
                  color: "#e8e6e2",
                  fontSize: 13.5,
                  textDecoration: "none",
                }}
              >
                <span style={{ overflowWrap: "anywhere" }}>{f.filename}</span>
                <span style={{ color: "#6a6a72", fontSize: 12, flexShrink: 0 }}>
                  {f.size} ↓
                </span>
              </a>
            ))}
          </Section>
        )}

        {blind && (
          <p style={{ color: "#6a6a72", fontSize: 13, marginTop: 24, lineHeight: 1.6 }}>
            Включена слепая оценка: данные заявителя и вложения скрыты.
          </p>
        )}
      </div>
    </main>
  );
}
