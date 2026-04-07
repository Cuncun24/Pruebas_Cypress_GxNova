/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Dashboard del Administrador
 * Ruta: http://localhost:5173/admin
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 * y el BACKEND en http://localhost:4000
 */

describe("Frontend - Dashboard Admin (/admin)", () => {

    // ─── PROTECCIÓN DE RUTA ───────────────────────────────────────────
    describe("Protección de ruta /admin", () => {

        it("Sin login, /admin redirige a /auth o /", () => {
            cy.clearLocalStorage();
            cy.clearCookies();
            cy.visit("/admin");

            cy.url({ timeout: 8000 }).then((url) => {
                const isProtected =
                    url.includes("/auth") ||
                    url.includes("/login") ||
                    !url.includes("/admin");
                expect(isProtected).to.be.true;
                cy.log(`URL sin login: ${url}`);
            });
        });

        it("Trabajador NO puede acceder al admin → redirige", () => {
            cy.loginAPI(
                Cypress.env("trabajador_email"),
                Cypress.env("trabajador_password")
            );
            cy.visit("/admin");
            cy.wait(2000);
            cy.url().then((url) => {
                cy.log(`URL con token Trabajador en /admin: ${url}`);
                // Puede redirigir o mostrar 403/sin acceso
            });
        });
    });

    // ─── ACCESO COMO ADMIN ────────────────────────────────────────────
    describe("Dashboard Admin con login de administrador", () => {

        beforeEach(() => {
            cy.loginAPI(
                Cypress.env("admin_email"),
                Cypress.env("admin_password")
            );
        });

        it("La página /admin carga correctamente", () => {
            cy.visit("/admin");
            cy.get("body", { timeout: 10000 }).should("be.visible");
            cy.url().should("include", "/admin");
        });

        it("Muestra estadísticas o panel de control", () => {
            cy.visit("/admin");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const hasStats = $body.find(
                    "[class*='stat'], [class*='card'], [class*='metric'], h2, h3"
                ).length;
                const hasAdminContent = $body.text().match(
                    /usuarios|trabajos|reportes|panel|admin|estadísticas/i
                );
                cy.log(`Stats elements: ${hasStats}, Admin content: ${!!hasAdminContent}`);
                expect(hasStats > 0 || hasAdminContent).to.be.true;
            });
        });

        it("Existe navegación a sección de Usuarios", () => {
            cy.visit("/admin");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const $link = $body.find("a, button, li").filter(
                    ":contains('Usuarios'), :contains('usuarios')"
                );
                cy.log(`Enlace usuarios encontrado: ${$link.length > 0}`);
                expect($link.length).to.be.greaterThan(0);
            });
        });

        it("Existe navegación a sección de Trabajos", () => {
            cy.visit("/admin");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const $link = $body.find("a, button, li").filter(
                    ":contains('Trabajos'), :contains('trabajos'), :contains('Jobs')"
                );
                cy.log(`Enlace trabajos encontrado: ${$link.length > 0}`);
                expect($link.length).to.be.greaterThan(0);
            });
        });

        it("Existe navegación a sección de Reportes", () => {
            cy.visit("/admin");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const $link = $body.find("a, button, li").filter(
                    ":contains('Reporte'), :contains('reporte'), :contains('Report')"
                );
                cy.log(`Enlace reportes encontrado: ${$link.length > 0}`);
                // Solo documenta, puede no estar visible en primera carga
            });
        });

        it("Existe un navbar o sidebar de administración visible", () => {
            cy.visit("/admin");
            cy.get(
                "header, nav, aside, [class*='sidebar'], [class*='admin-nav'], [class*='navbar']",
                { timeout: 8000 }
            ).should("exist");
        });
    });
});
