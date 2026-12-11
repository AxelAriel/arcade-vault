"use server";

import { Resend } from "resend";

export interface ContactState {
  status: "idle" | "success" | "error";
  /** Nombre ya recortado, para el mensaje de éxito. */
  name?: string;
  /** Mensaje legible en español para el error general. */
  error?: string;
  /** Error por campo. */
  fields?: Partial<Record<"name" | "email" | "msg", string>>;
}

const MAX_NAME = 80;
const MAX_EMAIL = 254;
const MAX_MSG = 2000;
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

const GENERIC_ERROR = "No pudimos enviar tu mensaje, inténtalo de nuevo.";

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function sendContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const name = field(formData, "name");
  const email = field(formData, "email");
  const msg = field(formData, "msg");

  // Honeypot: un humano nunca lo rellena. Se responde éxito sin enviar nada
  // para no darle al bot ninguna señal.
  if (field(formData, "website") !== "") {
    return { status: "success", name: name || "JUGADOR" };
  }

  const fields: NonNullable<ContactState["fields"]> = {};

  if (!name) fields.name = "Escribe tu nombre.";
  else if (name.length > MAX_NAME) fields.name = `Máximo ${MAX_NAME} caracteres.`;

  if (!email) fields.email = "Escribe tu correo.";
  else if (email.length > MAX_EMAIL || !EMAIL_RE.test(email)) {
    fields.email = "Introduce un correo válido.";
  }

  if (!msg) fields.msg = "Escribe un mensaje.";
  else if (msg.length > MAX_MSG) fields.msg = `Máximo ${MAX_MSG} caracteres.`;

  if (Object.keys(fields).length > 0) {
    return { status: "error", error: "Revisa los campos marcados.", fields };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;

  if (!apiKey || !to || !from) {
    console.error(
      "[contacto] Falta configuración: RESEND_API_KEY, CONTACT_TO_EMAIL y CONTACT_FROM_EMAIL son obligatorias.",
    );
    return { status: "error", error: GENERIC_ERROR };
  }

  // El nombre va en el asunto: se quitan saltos de línea para evitar inyección de cabeceras.
  const subjectName = name.replace(/[\r\n]+/g, " ");

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${subjectName}`,
      text: `Nombre: ${subjectName}\nCorreo: ${email}\n\n${msg}`,
    });

    if (error) {
      console.error(`[contacto] Resend rechazó el envío: ${error.name}: ${error.message}`);
      return { status: "error", error: GENERIC_ERROR };
    }
  } catch (err) {
    console.error("[contacto] Fallo al contactar con Resend:", err instanceof Error ? err.message : err);
    return { status: "error", error: GENERIC_ERROR };
  }

  return { status: "success", name };
}
