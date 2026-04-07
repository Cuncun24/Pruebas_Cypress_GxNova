/// <reference types="cypress" />

/**
 * PRUEBA FRONTEND E2E: Publicar un Trabajo (/crear-trabajo)
 *
 * Formulario con los campos:
 *   - Categoría (select)
 *   - Título (input text)
 *   - Descripción (textarea)
 *   - Tipo de Pago (select: "dinero" | "trueque")
 *   - Monto COP (input number) ← aparece solo si tipo_pago = "dinero"
 *   - Descripción del Trueque (textarea) ← aparece solo si tipo_pago = "trueque"
 *   - Ubicación (input text)
 *   - Latitud / Longitud (opcionales)
 *   - Fecha Estimada (date, opcional)
 *   - Foto (file, opcional)
 *
 * Botón de submit: "Publicar Trabajo"
 * Tras éxito: redirige a /detalles/:id
 */

describe("Frontend E2E - Publicar un Trabajo (/crear-trabajo)", () => {
  // ─── LOGIN ANTES DE CADA TEST ─────────────────────────────
  beforeEach(() => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    ).then(() => {
      cy.visit("/crear-trabajo");
      cy.url({ timeout: 10000 }).should("include", "/crear-trabajo");
      cy.get("form", { timeout: 10000 }).should("be.visible");
    });
  });

  // ─── CARGA DEL FORMULARIO ─────────────────────────────────
  describe("Carga de /crear-trabajo", () => {
    it("La página carga correctamente con el formulario visible", () => {
      cy.get("h1").should("contain.text", "Publicar Nuevo Trabajo");
      cy.get("form").should("be.visible");
    });

    it("El select de Categoría carga las categorías", () => {
      cy.get("select").first().should("be.visible");
      // Esperar a que la API devuelva las categorías (más de la opción vacía)
      cy.get("select")
        .first()
        .find("option")
        .should("have.length.greaterThan", 1);
    });

    it("Existen todos los campos obligatorios", () => {
      cy.get("input[type='text']").first().should("be.visible");
      cy.get("textarea").first().should("be.visible");
      cy.get("select").should("have.length.at.least", 2);
      cy.get(
        "input[placeholder*='Bogotá'], input[placeholder*='Colombia']",
      ).should("exist");
    });

    it("Botón Publicar Trabajo visible", () => {
      cy.get("button[type='submit']")
        .should("be.visible")
        .and("contain.text", "Publicar Trabajo");
    });

    it("Botón Cancelar visible", () => {
      cy.contains("button", "Cancelar").should("be.visible");
    });
  });

  // ─── VALIDACIÓN FORMULARIO ───────────────────────────────
  describe("Validación del formulario", () => {
    it("No permite enviar formulario vacío", () => {
      cy.get("button[type='submit']").click();
      cy.url().should("include", "/crear-trabajo");
    });

    it("Cancelar redirige a /servicios", () => {
      cy.contains("button", "Cancelar").click();
      cy.url({ timeout: 8000 }).should("include", "/servicios");
    });
  });

  // ─── CAMBIO DE TIPO DE PAGO ──────────────────────────────
  describe("Campo condicional según tipo de pago", () => {
    it("Trueque oculta monto", () => {
      cy.get("select").eq(1).select("trueque");

      // FIX: El componente tiene inputs type="number" para Latitud y Longitud
      // que siempre están en el DOM. Buscamos el input de monto por su placeholder
      // específico, no por tipo genérico.
      cy.get("input[placeholder='500000']").should("not.exist");

      // Al seleccionar trueque aparece el textarea de descripción_trueque
      // (además del de descripción principal) → al menos 2 textareas
      cy.get("textarea").should("have.length.at.least", 2);
    });

    it("Dinero muestra monto", () => {
      cy.get("select").eq(1).select("dinero");
      cy.get("input[placeholder='500000']").should("be.visible");
    });
  });

  // ─── FLUJO COMPLETO PUBLICAR TRABAJO ─────────────────────
  describe("Flujo completo - Publicar trabajo", () => {
    it("Completa formulario y publica trabajo", () => {
      // Interceptar la llamada al API para ver la respuesta exacta
      cy.intercept("POST", "**/api/trabajos").as("crearTrabajo");

      // Esperar a que la API cargue las categorías antes de seleccionar
      cy.get("select")
        .first()
        .find("option")
        .should("have.length.greaterThan", 1) // Espera hasta que lleguen las opciones
        .then(($options) => {
          const primerValor = $options
            .toArray()
            .find((opt) => opt.value !== "")?.value;
          if (primerValor) {
            cy.get("select").first().select(primerValor);
          }
        });

      // Título
      cy.get("input[type='text']")
        .first()
        .clear()
        .type("Prueba Cypress - Electricista");

      // Descripción principal
      cy.get("textarea")
        .first()
        .clear()
        .type("Trabajo publicado automáticamente con Cypress");

      // Tipo de pago: dinero
      cy.get("select").eq(1).select("dinero");

      // Monto
      cy.get("input[placeholder='500000']").clear().type("250000");

      // Ubicación
      cy.get("input[placeholder='Bogotá, Colombia']")
        .clear()
        .type("Bogotá, Colombia");

      // Interceptar alert para que no bloquee el test
      cy.on("window:alert", (texto) => {
        console.log("Alert recibido: " + texto);
      });

      // Enviar formulario
      cy.get("button[type='submit']").click();

      // Esperar respuesta del API y loguear el resultado
      cy.wait("@crearTrabajo", { timeout: 15000 }).then((interception) => {
        const status = interception.response.statusCode;
        const body = JSON.stringify(interception.response.body);
        cy.log(`API respondió ${status}: ${body}`);

        // Si el API falla, el test debe fallar con un mensaje claro
        expect(
          status,
          `El API devolvió ${status}. Respuesta: ${body}`
        ).to.eq(201);
      });

      // Redirección esperada tras publicar exitosamente
      cy.url({ timeout: 15000 }).should("include", "/detalles/").then((url) => {
        cy.log("URL final: " + url);
      });
    });
  });
});
