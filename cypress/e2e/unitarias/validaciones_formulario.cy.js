/// <reference types="cypress" />

/**
 * PRUEBAS UNITARIAS: Validaciones de Formularios
 *
 * Prueba el comportamiento aislado de los formularios de la app:
 * - Validación de campos requeridos
 * - Comportamiento condicional (campos que aparecen/desaparecen)
 * - Reglas de validación de formato (email, longitud, etc.)
 *
 * Estas pruebas se ejecutan directamente sobre la UI sin depender
 * de resultados del backend (usan intercept cuando es necesario).
 */

describe(" Unitarias - Validaciones de Formularios", () => {

    // ─── FORMULARIO DE LOGIN (/auth) ──────────────────────────────────
    describe("Formulario de Login", () => {

        beforeEach(() => {
            cy.visit("/auth");
        });

        it("Email sin formato '@' impide el envío", () => {
            cy.get(
                "input[type='email'], input[name='correo'], input[placeholder*='correo']",
                { timeout: 8000 }
            ).first().clear().type("noesvalidemail");

            cy.get("button[type='submit']").click({ force: true });

            // Debe permanecer en /auth (HTML5 validation o validación custom)
            cy.url().should("include", "/auth");
        });

        it("Campos vacíos impiden el envío del formulario", () => {
            cy.get("button[type='submit']").click({ force: true });
            cy.url().should("include", "/auth");
        });

        it("Solo email sin contraseña → no puede hacer login", () => {
            cy.get(
                "input[type='email'], input[name='correo'], input[placeholder*='correo']",
                { timeout: 8000 }
            ).first().clear().type("usuario@test.com");

            cy.get("button[type='submit']").click({ force: true });
            cy.url().should("include", "/auth");
        });

        it("Contraseña con caracteres especiales es aceptada en el campo", () => {
            cy.get(
                "input[type='password'], input[name='contrasena']",
                { timeout: 8000 }
            ).first().clear().type("P@ssw0rd!#$%");

            cy.get(
                "input[type='password'], input[name='contrasena']"
            ).first().should("have.value", "P@ssw0rd!#$%");
        });

        it("El campo de contraseña está enmascarado (type='password')", () => {
            cy.get("input[type='password']", { timeout: 8000 })
                .should("have.length.greaterThan", 0)
                .first()
                .should("have.attr", "type", "password");
        });
    });

    // ─── FORMULARIO DE PUBLICAR TRABAJO (/crear-trabajo) ─────────────
    describe("Formulario de Publicar Trabajo", () => {

        beforeEach(() => {
            cy.loginAPI(
                Cypress.env("empleador_email"),
                Cypress.env("empleador_password")
            );
            cy.visit("/crear-trabajo");
            cy.get("form", { timeout: 10000 }).should("be.visible");
        });

        it("Formulario vacío no puede ser enviado", () => {
            cy.get("button[type='submit']").click();
            cy.url().should("include", "/crear-trabajo");
        });

        it("Seleccionar 'trueque' en tipo de pago muestra textarea de trueque y oculta monto", () => {
            cy.get("select").eq(1).select("trueque");
            // El input de monto con placeholder '500000' no debe existir
            cy.get("input[placeholder='500000']").should("not.exist");
            // Debe haber al menos 2 textareas (descripción + descripción trueque)
            cy.get("textarea").should("have.length.at.least", 2);
        });

        it("Seleccionar 'dinero' en tipo de pago muestra el campo de monto", () => {
            cy.get("select").eq(1).select("dinero");
            cy.get("input[placeholder='500000']").should("be.visible");
        });

        it("El campo de título acepta texto y lo muestra correctamente", () => {
            cy.get("input[type='text']").first().clear().type("Título de prueba unitaria");
            cy.get("input[type='text']").first().should("have.value", "Título de prueba unitaria");
        });

        it("El campo de descripción acepta texto largo", () => {
            const textoLargo = "Este es un texto de descripción largo ".repeat(10);
            cy.get("textarea").first().clear().type(textoLargo);
            cy.get("textarea").first().should("not.have.value", "");
        });

        it("El campo de ubicación acepta texto con caracteres especiales", () => {
            cy.get("input[placeholder='Bogotá, Colombia']")
                .clear()
                .type("Bogotá, Cundinamarca - Colombia");
            cy.get("input[placeholder='Bogotá, Colombia']")
                .should("have.value", "Bogotá, Cundinamarca - Colombia");
        });

        it("El botón Cancelar limpia/regresa sin enviar el formulario", () => {
            cy.get("input[type='text']").first().type("Trabajo que no se enviará");
            cy.contains("button", "Cancelar").click();
            cy.url({ timeout: 5000 }).should("include", "/servicios");
        });
    });

    // ─── COMPORTAMIENTO DE TABS / SECCIONES ──────────────────────────
    describe("Cambio entre Login y Registro en /auth", () => {

        beforeEach(() => {
            cy.visit("/auth");
        });

        it("Existe al menos un botón/enlace para cambiar al formulario de registro", () => {
            cy.get("button, a", { timeout: 8000 })
                .filter(":contains('Registrar'), :contains('Crear cuenta'), :contains('Registro'), :contains('Sign up')")
                .should("exist");
        });

        it("Click en 'Crear cuenta' o 'Registrar' muestra el formulario de registro", () => {
            cy.get("button, a", { timeout: 8000 })
                .filter(":contains('Registrar'), :contains('Crear cuenta'), :contains('Registro')")
                .first()
                .click({ force: true });

            cy.wait(500);

            // El formulario debe cambiar (aparece campo de nombre u otro campo de registro)
            cy.get("body").then(($body) => {
                const hasNameField = $body.find(
                    "input[name='nombre'], input[placeholder*='nombre'], input[placeholder*='Name']"
                ).length;
                const hasRegisterButton = $body.find("button").filter(
                    ":contains('Registrar'), :contains('Crear')"
                ).length;
                cy.log(`Campo nombre: ${hasNameField}, Botón registrar: ${hasRegisterButton}`);
                expect(hasNameField > 0 || hasRegisterButton > 0).to.be.true;
            });
        });
    });
});
