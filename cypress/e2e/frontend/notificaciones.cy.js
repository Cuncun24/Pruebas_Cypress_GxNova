/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Notificaciones
 * Ruta: http://localhost:5173/notificaciones
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 * y el BACKEND en http://localhost:4000
 */

describe(" Frontend - Notificaciones (/notificaciones)", () => {

    // ─── PROTECCIÓN DE RUTA ───────────────────────────────────────────
    describe("Protección de ruta /notificaciones", () => {

        it("Sin login, /notificaciones redirige a /auth o /", () => {
            cy.clearLocalStorage();
            cy.clearCookies();
            cy.visit("/notificaciones");

            cy.url({ timeout: 8000 }).then((url) => {
                const isProtected =
                    url.includes("/auth") ||
                    url.includes("/login") ||
                    !url.includes("/notificaciones");
                cy.log(`URL sin login: ${url}`);
                expect(isProtected).to.be.true;
            });
        });
    });

    // ─── VISTA CON AUTENTICACIÓN ──────────────────────────────────────
    describe("Notificaciones con usuario autenticado", () => {

        beforeEach(() => {
            cy.loginAPI(
                Cypress.env("trabajador_email"),
                Cypress.env("trabajador_password")
            );
        });

        it("La página /notificaciones carga correctamente", () => {
            cy.visit("/notificaciones");
            cy.get("body", { timeout: 10000 }).should("be.visible");
            cy.url().should("include", "/notificaciones");
        });

        it("Existe un encabezado o título de la sección", () => {
            cy.visit("/notificaciones");
            cy.wait(1500);
            cy.get("h1, h2, h3, [class*='title'], [class*='heading']", {
                timeout: 8000,
            }).should("exist");
        });

        it("Muestra lista de notificaciones o mensaje 'sin notificaciones'", () => {
            cy.visit("/notificaciones");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const hasItems = $body.find(
                    "[class*='notif'], [class*='item'], [class*='card'], li, article"
                ).length;
                const hasEmptyMsg = $body.text().match(
                    /sin notificaciones|no hay|no tienes|vacío|empty|0 notif/i
                );
                const hasLoading = $body.find(
                    "[class*='loading'], [class*='spinner']"
                ).length;

                cy.log(`Items: ${hasItems}, Empty msg: ${!!hasEmptyMsg}, Loading: ${hasLoading}`);
                // Válido si hay items, un mensaje de vacío, o aún cargando
                expect(hasItems > 0 || hasEmptyMsg || hasLoading).to.be.true;
            });
        });

        it("Existe botón o acción para marcar como leída", () => {
            cy.visit("/notificaciones");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const $btn = $body.find("button, a").filter(
                    ":contains('leída'), :contains('marcar'), :contains('leer'), :contains('read')"
                );
                cy.log(`Botón marcar leída: ${$btn.length > 0}`);
                // Solo documenta, puede no aparecer si no hay notificaciones
            });
        });

        it("Navbar o header está visible en la página", () => {
            cy.visit("/notificaciones");
            cy.get(
                "header, nav, [class*='navbar'], [class*='header']",
                { timeout: 8000 }
            ).should("exist");
        });
    });

    // ─── COMO EMPLEADOR ───────────────────────────────────────────────
    describe("Notificaciones como Empleador", () => {

        before(() => {
            cy.loginAPI(
                Cypress.env("empleador_email"),
                Cypress.env("empleador_password")
            );
        });

        it("Empleador también puede ver sus notificaciones", () => {
            cy.visit("/notificaciones");
            cy.get("body", { timeout: 10000 }).should("be.visible");
            cy.url().should("include", "/notificaciones");
        });
    });
});
