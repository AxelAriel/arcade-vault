"use client";

import { useActionState, useState } from "react";
import { sendContact, type ContactState } from "../about/actions";

const initialState: ContactState = { status: "idle" };

/**
 * Envoltorio: «ENVIAR OTRO MENSAJE» cambia la `key` y remonta el formulario,
 * que es la forma de reiniciar el estado de `useActionState`.
 */
export function ContactForm() {
  const [round, setRound] = useState(0);
  return <ContactFormInner key={round} onReset={() => setRound((n) => n + 1)} />;
}

function ContactFormInner({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(sendContact, initialState);
  // Inputs controlados: React 19 vacía los no controlados tras cada envío y
  // aquí el visitante debe conservar lo escrito si algo falla.
  const [form, setForm] = useState({ name: "", email: "", msg: "" });

  // `shake` se activa cuando llega un resultado de error nuevo y se apaga al
  // terminar la animación, para que un segundo error vuelva a dispararla.
  const [seen, setSeen] = useState(state);
  const [shake, setShake] = useState(false);
  if (seen !== state) {
    setSeen(state);
    setShake(state.status === "error");
  }

  const success = state.status === "success";
  const errors = state.status === "error" ? state.fields : undefined;

  return (
    <form
      className={"contact-form" + (shake ? " shake" : "")}
      action={formAction}
      noValidate
      onAnimationEnd={() => setShake(false)}
    >
      {!success ? (
        <>
          {state.status === "error" && state.error && (
            <div className="contact-error" role="alert">
              {state.error}
            </div>
          )}

          <div className={"field" + (errors?.name ? " invalid" : "")}>
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="px_kai"
              autoComplete="name"
              aria-invalid={!!errors?.name}
            />
            {errors?.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className={"field" + (errors?.email ? " invalid" : "")}>
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jugador@vault.gg"
              autoComplete="email"
              aria-invalid={!!errors?.email}
            />
            {errors?.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className={"field" + (errors?.msg ? " invalid" : "")}>
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea
              id="contact-msg"
              name="msg"
              rows={5}
              value={form.msg}
              onChange={(e) => setForm({ ...form, msg: e.target.value })}
              placeholder="Cuéntanos qué tienes en mente…"
              aria-invalid={!!errors?.msg}
            ></textarea>
            {errors?.msg && <span className="field-error">{errors.msg}</span>}
          </div>

          {/* Honeypot: invisible para personas; los bots lo rellenan. */}
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="contact-website">NO RELLENAR</label>
            <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          <button className="btn xl press" type="submit" style={{ width: "100%" }} disabled={pending}>
            {pending ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {(state.name ?? "JUGADOR").toUpperCase()}.
              <span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={onReset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
