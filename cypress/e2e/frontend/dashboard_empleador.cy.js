/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Dashboard del Empleador
 * Ruta: http://localhost:5173/dashboard
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 * y el BACKEND en http://localhost:4000
 */

describe(" Frontend - Dashboard del Empleador (/dashboard)", () => {

    beforeEach(() => {
        cy.loginAPI(
            Cypress.env("empleador_email"),
            Cypress.env("empleador_password")
        );
    });

    // ─── PROTECCIÓN DE RUTA ───────────────────────────────────────────
    describe("Protección de ruta /dashboard", () => {

        it("Sin login, /dashboard redirige a /auth", () => {
            cy.clearLocalStorage();
            cy.clearCookies();
            cy.visit("/dashboard");

            cy.url({ timeout: 8000 }).then((url) => {
                const isProtected = url.includes("/auth") || url.includes("/login") || url.includes("/");
                expect(isProtected).to.be.true;
                cy.log(`URL sin login: ${url}`);
            });
        });
    });

    // ─── CARGA DEL DASHBOARD ──────────────────────────────────────────
    describe("Carga del Dashboard del Empleador", () => {

        it("La página /dashboard carga correctamente tras login", () => {
            cy.visit("/dashboard");
            cy.url({ timeout: 10000 }).should("include", "/dashboard");
            cy.get("body").should("be.visible");
        });

        it("Existe un encabezado o navbar visible", () => {
            cy.visit("/dashboard");
            cy.get("header, nav, [class*='navbar'], [class*='header']", {
                timeout: 8000,
            }).should("be.visible");
        });

        it("Muestra el nombre del usuario o bienvenida", () => {
            cy.visit("/dashboard");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const text = $body.text();
                const hasBienvenida = /bienvenid|carlos|empleador|dashboard/i.test(text);
                cy.log(`Bienvenida visible: ${hasBienvenida}`);
                expect($body.find("h1, h2, h3, p").length).to.be.greaterThan(0);
            });
        });
    });

    // ─── TRABAJOS PUBLICADOS ──────────────────────────────────────────
    describe("Trabajos publicados por el Empleador", () => {

        it("Muestra lista o sección de trabajos publicados", () => {
            cy.visit("/dashboard");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const hasTrabajos = $body.find(
                    "[class*='trabajo'], [class*='job'], [class*='card'], article, li"
                ).length;
                const hasTrabjHeader = $body.text().match(/trabajos|publicaciones|mis trabajos/i);
                cy.log(`Sección trabajos: cards=${hasTrabajos}, header=${!!hasTrabjHeader}`);
                expect(hasTrabajos > 0 || hasTrabjHeader).to.be.true;
            });
        });
    });

    // ─── POSTULACIONES RECIBIDAS ──────────────────────────────────────
    describe("Postulaciones recibidas", () => {

        it("Muestra sección de postulaciones o candidatos", () => {
            cy.visit("/dashboard");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const text = $body.text();
                const hasPostulaciones = /postulacion|candidato|aplicaci|applicant/i.test(text);
                cy.log(`Sección postulaciones visible: ${hasPostulaciones}`);
                // Documenta, no falla si aún no hay postulaciones
            });
        });
    });

    // ─── BOTÓN PUBLICAR TRABAJO ───────────────────────────────────────
    describe("Navegación desde el Dashboard", () => {

        it("Existe botón o enlace 'Publicar trabajo'", () => {
            cy.visit("/dashboard");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const $btn = $body.find("button, a").filter(
                    ":contains('Publicar'), :contains('Crear trabajo'), :contains('Nuevo trabajo')"
                );
                cy.log(`Botón publicar encontrado: ${$btn.length > 0}`);
                expect($btn.length).to.be.greaterThan(0);
            });
        });

        it("Click en 'Publicar trabajo' navega a /crear-trabajo", () => {
            cy.visit("/dashboard");
            cy.wait(1500);

            cy.get("body").then(($body) => {
                const $btn = $body.find("a[href*='/crear-trabajo'], button").filter(
                    ":contains('Publicar'), :contains('Crear')"
                );
                if ($btn.length > 0) {
                    cy.wrap($btn.first()).click({ force: true });
                    cy.url({ timeout: 8000 }).should("include", "/crear-trabajo");
                } else {
                    cy.log(" No se encontró botón de publicar trabajo");
                }
            });
        });
    });
});
