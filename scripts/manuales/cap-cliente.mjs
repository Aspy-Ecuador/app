// Capturas del manual del CLIENTE (paciente / familia). Requiere la BD de demo recién creada (reset.sh).
import { browser, context, login, go, settle, shot as rawShot, mark, sel, ASSETS, WEB, fill, ventanaCita, recorteCita, cerrarCita, citasDe, esFutura, abrirCitaEnMes, calendarioArriba, shotPdf } from "./lib.mjs";

const D = "cliente/";
const shot = (p, n, o) => rawShot(p, D + n, o);
const fails = [];
const ONLY = process.env.ONLY?.split(","); const step = async (name, fn) => { if (ONLY && !ONLY.includes(name)) return; try { await fn(); } catch (e) { fails.push(name); console.log("FALLÓ", name, e.message.split("\n")[0]); } };

const b = await browser();
const ctx = await context(b);
const p = await ctx.newPage();
p.on("console", (m) => m.type() === "error" && console.log("  consola:", m.text().slice(0, 160)));

try {
  // ── Entrar ──
  await step("landing", async () => {
    await p.goto(WEB + "/"); await settle(p, 2500);
    await mark(p, p.getByRole("link", { name: /^Ingresar/ }).first(), "1");
    await shot(p, "01-landing-ingresar");
  });
  await step("login", async () => {
    await p.goto(WEB + "/login"); await settle(p);
    await p.fill('input[type="email"], input[name="email"]', "sofia.ramirez@gmail.com");
    await p.fill('input[type="password"]', "Aspy2026");
    await mark(p, p.locator('input[type="email"], input[name="email"]'), "1");
    await mark(p, p.locator('input[type="password"]'), "2");
    await mark(p, p.getByRole("button", { name: /Iniciar sesión|Ingresar|Entrar/i }).first(), "3");
    await shot(p, "02-login");
    await mark(p, p.getByRole("link", { name: "Regístrate" }), "");
    await shot(p, "03-login-registro");
    await p.getByRole("button", { name: /Olvidaste tu contraseña/ }).click(); await p.waitForTimeout(400);
    await mark(p, p.locator(".MuiAlert-root").last(), "");
    await shot(p, "03b-login-olvido");
  });

  // ── Panel ──
  await login(p, "sofia.ramirez@gmail.com", "Aspy2026"); await settle(p, 1200);
  await step("panel", async () => {
    await shot(p, "08-panel");
    await mark(p, p.locator(".MuiDrawer-root, nav").first(), "");
    await shot(p, "09-menu-lateral", { clip: { x: 0, y: 0, width: 240, height: 900 } });
  });
  // Avisos: lo que el sistema le cuenta a la familia (comprobante aprobado o rechazado, cambios en una cita…)
  await step("avisos", async () => {
    await go(p, "/avisos"); await settle(p, 900);
    await mark(p, p.getByRole("button", { name: /^Avisos/ }).first(), "1");
    await mark(p, p.getByRole("list", { name: "Tus avisos" }).getByRole("listitem").first(), "2");
    await mark(p, p.getByRole("button", { name: "Marcar todos como leídos" }), "3");
    await shot(p, "08b-avisos");
    await go(p, "/dashboard"); await settle(p, 900);
  });
  await step("leyenda", async () => {
    const legend = p.getByText("Estado", { exact: true }).first().locator("xpath=..");
    const box = await legend.boundingBox();
    await rawShot(p, D + "10-leyenda", { clip: { x: box.x - 8, y: box.y - 8, width: Math.min(box.width + 16, 900), height: box.height + 16 } });
  });
  await step("cita-detalle", async () => {
    await p.locator(".fc-next-button, button[title*='Next'], button[aria-label*='next' i]").first().click().catch(() => p.locator(".fc-toolbar button").nth(1).click());
    await p.waitForTimeout(800);
    await calendarioArriba(p);
    await p.locator(".fc-event").filter({ hasText: "Psicología" }).first().click(); await p.waitForTimeout(700);
    await mark(p, p.getByRole("button", { name: "Cancelar cita" }), "");
    await shot(p, "11-cita-detalle-cancelar");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  });

  // Cita virtual: el detalle muestra la modalidad y el botón para entrar a la reunión
  await step("cita-virtual", async () => {
    // Una cita virtual de Sofía con el pago ya aprobado: ahí aparece el botón para entrar a la reunión
    const cita = (await citasDe("sofia.ramirez@gmail.com")).find((c) => c.appointment_status?.appointment_status_id === 2 && c.es_virtual && c.enlace_virtual && esFutura(c));
    await go(p, "/dashboard");
    await abrirCitaEnMes(p, cita, "virtual");
    await mark(p, ventanaCita(p).getByRole("link", { name: "Entrar a la reunión" }), "");
    await shot(p, "11b-cita-virtual", { clip: await recorteCita(p) });
    await cerrarCita(p);
    await p.getByRole("button", { name: "Semana", exact: true }).click(); await p.waitForTimeout(600);
  });

  // ── Agendar una cita ──
  await step("agendar", async () => {
    await go(p, "/agendar-cita");
    await sel(p, "Servicio").click(); await p.waitForTimeout(400);
    await shot(p, "12-agendar-servicio");
    await p.getByRole("option", { name: "Psicología" }).click(); await p.waitForTimeout(300);
    await sel(p, "Profesional").click(); await p.waitForTimeout(400);
    await shot(p, "13-agendar-profesional");
    await p.getByRole("option", { name: "Lucía Mendoza" }).click(); await p.waitForTimeout(700);
    await mark(p, p.locator(".MuiDateCalendar-root, .MuiPickersLayout-root").first(), "");
    await shot(p, "14-agendar-dias");
    await p.getByRole("gridcell", { name: "15" }).click(); await p.waitForTimeout(700);
    await p.getByRole("button", { name: /15:00/ }).first().click(); await p.waitForTimeout(400);
    await mark(p, p.getByRole("group", { name: "Modalidad de la cita" }), "1");
    await mark(p, p.getByRole("gridcell", { name: "15" }), "2");
    await mark(p, p.getByRole("button", { name: /15:00/ }).first(), "3");
    await mark(p, p.getByRole("button", { name: "Proceder a pagar" }), "4");
    await shot(p, "15-agendar-hora", { fullPage: true });
  });
  await step("pagar", async () => {
    await p.getByRole("button", { name: "Proceder a pagar" }).click(); await settle(p);
    await mark(p, p.getByText("Datos de transferencia").locator("xpath=ancestor::div[contains(@class,'MuiPaper') or contains(@class,'MuiBox')][2]"), "1");
    await shot(p, "16-pagar-datos", { fullPage: true });
    await p.locator('input[type="file"]').setInputFiles(ASSETS + "/comprobante.png"); await settle(p, 1500);
    await mark(p, p.getByText("Archivo cargado correctamente").locator("xpath=../.."), "1");
    await mark(p, p.getByRole("button", { name: /Continuar/ }), "2");
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
    await shot(p, "17-pagar-comprobante");
    await p.getByRole("button", { name: /Continuar/ }).click(); await settle(p);
    await mark(p, p.getByRole("button", { name: /Finalizar reserva/ }), "");
    await shot(p, "18-pagar-revisar");
    await p.getByRole("button", { name: /Finalizar reserva/ }).click(); await settle(p, 1500);
    await shot(p, "19-pagar-listo");
    await p.getByRole("button", { name: "Aceptar" }).click().catch(() => {}); await settle(p, 1000);
  });
  await step("cita-guardada", async () => {
    await go(p, "/dashboard");
    await p.locator(".fc-toolbar button").nth(1).click().catch(() => {}); await p.waitForTimeout(800);
    await calendarioArriba(p);
    await p.locator(".fc-event").filter({ hasText: "Psicología" }).last().click(); await p.waitForTimeout(700);
    await shot(p, "20-cita-guardada");
    await p.keyboard.press("Escape");
  });

  // ── Recibos, servicios, reportes ──
  await step("recibos", async () => {
    await go(p, "/recibos");
    await mark(p, p.locator('[data-testid="DownloadRoundedIcon"]').first(), "");
    await shot(p, "21-recibos");
  });
  // El recibo descargado (PDF): con el logo oficial y los colores de ASPY
  await step("recibo-pdf", async () => {
    await go(p, "/recibos"); await settle(p, 800);
    await shotPdf(p, () => p.locator('[data-testid="DownloadRoundedIcon"]').first().click(), D + "21b-recibo-pdf");
  });
  await step("servicios", async () => { await go(p, "/consultarServicios"); await shot(p, "22-servicios"); });
  await step("reportes", async () => {
    await go(p, "/reportes");
    await mark(p, p.getByText("Ver reporte").first(), "");
    await shot(p, "23-reportes");
    await p.getByText("Ver reporte").first().click(); await settle(p, 2500);
    await shot(p, "24-reporte-abierto");
  });

  // ── Perfil y cuenta ──
  await step("perfil", async () => {
    await go(p, "/perfil");
    await mark(p, p.locator('[data-testid="EditIcon"], [data-testid="EditRoundedIcon"]').first(), "");
    await shot(p, "25-perfil");
    await p.locator('[data-testid="EditIcon"], [data-testid="EditRoundedIcon"]').first().click(); await settle(p);
    await shot(p, "26-perfil-editar");
  });
  await step("menu-usuario", async () => {
    await go(p, "/dashboard");
    await p.locator('[data-testid="MoreVertRoundedIcon"], [data-testid="MoreVertIcon"]').first().click(); await p.waitForTimeout(500);
    await rawShot(p, D + "27-menu-usuario", { clip: { x: 0, y: 520, width: 480, height: 380 } });
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  });
  // Privacidad y mis datos: qué aceptó, sus derechos y el retiro del consentimiento (aquí no se retira nada)
  await step("privacidad", async () => {
    await go(p, "/privacidad"); await settle(p, 800);
    await mark(p, p.getByRole("button", { name: "Retirar mi consentimiento" }), "1");
    await mark(p, p.getByRole("button", { name: "Ver y corregir mis datos" }), "2");
    await shot(p, "35-privacidad");
    await p.getByRole("button", { name: "Retirar mi consentimiento" }).click(); await p.waitForTimeout(500);
    await mark(p, p.getByRole("button", { name: "Sí, retirar" }), "");
    await shot(p, "36-privacidad-retirar");
    await p.getByRole("button", { name: "No, conservar mi cuenta" }).click(); await p.waitForTimeout(400);
  });
  await step("modo-oscuro", async () => {
    const t = p.getByRole("button", { name: /Cambiar a modo/ }).first();
    await mark(p, t, "");
    await rawShot(p, D + "28-boton-modo", { clip: { x: 0, y: 0, width: 300, height: 110 } });
    await t.click(); await p.waitForTimeout(1200);
    await shot(p, "29-modo-oscuro");
    await p.getByRole("button", { name: /Cambiar a modo/ }).first().click(); await p.waitForTimeout(1200);
  });
  // La pantalla Manual de uso dentro del sistema (⋮ → Manual de uso): abre primero el manual del propio rol
  await step("manual-sistema", async () => {
    await go(p, "/manual"); await settle(p, 1500);
    const marco = p.frameLocator("iframe").first();
    await marco.locator("h1").first().waitFor({ timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(2500);
    await shot(p, "32-manual-en-sistema");
  });
} finally {
  await ctx.close();
}

// ── Primer ingreso de una cuenta que creó la fundación: pide aceptar la política ──
{
  const API = "http://127.0.0.1:8002/api";
  const J = { "Content-Type": "application/json", Accept: "application/json" };
  const c2 = await context(b);
  const p2 = await c2.newPage();
  try {
    await step("primer-ingreso", async () => {
      const admin = (await (await fetch(API + "/login", { method: "POST", headers: J, body: JSON.stringify({ email: "admin@aspy.com", password: "ADMIN" }) })).json()).access_token;
      const r = await fetch(API + "/user-account/crear", {
        method: "POST", headers: { ...J, Authorization: "Bearer " + admin },
        body: JSON.stringify({
          email: "rosa.paz@gmail.com", password: "Aspy2026", password_confirmation: "Aspy2026", role_id: 3, role: "client",
          first_name: "Rosa", last_name: "Paz", birthdate: "1992-11-03", gender_id: 2, occupation_id: 5, marital_status_id: 1, education_id: 5,
          phone: { number: "0998877665", type: "movil" }, identification: { type: "cedula", number: "0956781234" },
          address: { type: "casa", country_id: 1, state_id: 10, city_id: 46, primary_address: "Cdla. Alborada", secondary_address: "Mz. 5 Villa 2" },
        }),
      });
      if (r.status !== 201 && r.status !== 422) throw new Error("no se pudo crear la cuenta de demo: " + r.status);
      await login(p2, "rosa.paz@gmail.com", "Aspy2026"); await settle(p2, 1200);
      const ventana = p2.getByRole("dialog");
      await ventana.waitFor({ timeout: 15000 });
      // Al final de la política están las casillas: se marcan y recién entonces se puede aceptar
      const contenido = ventana.locator(".MuiDialogContent-root");
      await contenido.evaluate((e) => e.scrollTo(0, e.scrollHeight)); await p2.waitForTimeout(500);
      const casillas = ventana.locator('input[type="checkbox"]');
      for (let i = 0; i < (await casillas.count()); i++) await casillas.nth(i).check();
      await contenido.evaluate((e) => e.scrollTo(0, e.scrollHeight)); await p2.waitForTimeout(400);
      await mark(p2, ventana.getByRole("button", { name: "Acepto", exact: true }), "1");
      await mark(p2, ventana.getByRole("button", { name: "Cerrar sesión" }), "2");
      await rawShot(p2, D + "34-politica-primer-ingreso");
    });
    // Esa misma persona (ficticia) acepta y luego retira su consentimiento: su cuenta queda deshabilitada
    // y las listas de Secretaría y Administración la marcan con el escudo rojo (cap-staff y cap-admin).
    await step("retiro", async () => {
      await login(p2, "rosa.paz@gmail.com", "Aspy2026"); await settle(p2, 1200);
      const ventana = p2.getByRole("dialog");
      if (await ventana.isVisible().catch(() => false)) {
        await ventana.locator(".MuiDialogContent-root").evaluate((e) => e.scrollTo(0, e.scrollHeight)); await p2.waitForTimeout(400);
        const casillas = ventana.locator('input[type="checkbox"]');
        for (let i = 0; i < (await casillas.count()); i++) await casillas.nth(i).check();
        await ventana.getByRole("button", { name: "Acepto", exact: true }).click();
        await ventana.waitFor({ state: "hidden", timeout: 15000 });
      }
      await go(p2, "/privacidad"); await settle(p2, 800);
      await p2.getByRole("button", { name: "Retirar mi consentimiento" }).click(); await p2.waitForTimeout(400);
      await p2.getByRole("button", { name: "Sí, retirar" }).click();
      await p2.waitForURL(/motivo=consentimiento/, { timeout: 20000 }); await settle(p2, 800);
      await mark(p2, p2.locator(".MuiAlert-root").first(), "");
      await rawShot(p2, D + "37-consentimiento-retirado");
    });
  } finally {
    await c2.close();
  }
}

// ── En el celular ──
const m = await context(b, { width: 390, height: 844, mobile: true });
const mp = await m.newPage();
try {
  await step("movil", async () => {
    await login(mp, "sofia.ramirez@gmail.com", "Aspy2026"); await settle(mp, 1200);
    await rawShot(mp, D + "30-movil-panel");
    await mp.locator('[data-testid="MenuRoundedIcon"], [data-testid="MenuIcon"], button[aria-label*="menú" i], button[aria-label*="menu" i]').first().click(); await mp.waitForTimeout(700);
    await rawShot(mp, D + "31-movil-menu");
  });
} finally {
  await m.close();
  await b.close();
}
console.log(fails.length ? "Fallaron: " + fails.join(", ") : "Todo OK");
