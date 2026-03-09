/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Página de Inicio (Home)
 * Ruta: http://localhost:5173/
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 */

/// <reference types="cypress" />

describe("Frontend - Página de Inicio (Home)", () => {

    beforeEach(() => {
        cy.visit("/");
    });

    // CARGA DE LA PÁGINA
    describe("Carga inicial", () => {

        it("La página de inicio carga correctamente", () => {
            cy.url().should("include", "localhost:5173");

            cy.get("body").should("be.visible");
            cy.get("body").should("not.be.empty");
        });

        it("El título de la página contiene 'GxNova' o similar", () => {
            cy.title().then((title) => {
                cy.log(`Título actual: ${title}`);

                expect(
                    title.toLowerCase().includes("gxnova") ||
                    title.toLowerCase().includes("gx") ||
                    title.toLowerCase().includes("nova") ||
                    title.toLowerCase().includes("inicio") ||
                    title.toLowerCase().includes("home")
                ).to.be.true;
            });
        });

        it("Existe un encabezado o navbar visible", () => {
            cy.get("header, nav, [class*='navbar'], [class*='nav'], [class*='header']", {
                timeout: 8000,
            }).should("be.visible");
        });

    });

    // NAVEGACIÓN
    describe("Navegación desde el Home", () => {

        it("Existe un enlace o botón hacia la sección de servicios/trabajos", () => {
            cy.contains("a, button", /servicios|trabajos|explorar/i, { timeout: 8000 })
                .should("exist");
        });

        it("Existe un enlace o botón hacia login/registro", () => {
            cy.contains("a, button", /iniciar|login|registrar|entrar|acceder/i, { timeout: 8000 })
                .should("exist");
        });

        it("Click en enlace de Servicios navega a /servicios", () => {

            cy.contains("a, button", /servicios/i, { timeout: 10000 })
                .first()
                .click({ force: true });

            cy.url({ timeout: 10000 }).should("include", "/servicios");

        });

    });

    // SECCIONES DEL HOME
    describe("Contenido del Home", () => {

        it("Existe al menos un elemento de texto principal (heading)", () => {
            cy.get("h1, h2", { timeout: 8000 })
                .should("have.length.greaterThan", 0);
        });

        it("El pie de página (footer) es visible", () => {
            cy.get("footer, [class*='footer']", { timeout: 8000 })
                .should("exist");
        });

    });

});