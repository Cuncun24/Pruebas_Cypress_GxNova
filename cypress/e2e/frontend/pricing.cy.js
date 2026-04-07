/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Página de Precios / Suscripciones
 * Ruta: http://localhost:5173/pricing o /precios o /planes
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 */

describe("Frontend - Pricing / Planes (/pricing)", () => {

    beforeEach(() => {
        cy.visit("/pricing", { failOnStatusCode: false });
    });

    // ─── CARGA DE LA PÁGINA ───────────────────────────────────────────
    describe("Carga de /pricing", () => {

        it("La página /pricing carga correctamente", () => {
            cy.url().should("include", "/pricing");
            cy.get("body").should("be.visible");
        });

        it("Existe un encabezado o título visible", () => {
            cy.get("h1, h2", { timeout: 8000 }).should("exist");
        });

        it("La página tiene navbar visible", () => {
            cy.get(
                "header, nav, [class*='navbar'], [class*='header'], [class*='nav']",
                { timeout: 8000 }
            ).should("exist");
        });
    });

    // ─── PLANES DE PRECIOS ────────────────────────────────────────────
    describe("Contenido de planes y precios", () => {

        it("Muestra al menos 2 planes o cards de precios", () => {
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const hasCards = $body.find(
                    "[class*='plan'], [class*='card'], [class*='pricing'], [class*='precio'], article"
                ).length;
                cy.log(`Cards de pricing encontradas: ${hasCards}`);
                expect(hasCards).to.be.greaterThan(1);
            });
        });

        it("Los precios o valores monetarios son visibles", () => {
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const text = $body.text();
                // Debe haber monedas o montos
                const hasMoney = /\$|COP|USD|mes|año|gratis|free|price|precio/i.test(text);
                cy.log(`Contenido monetario visible: ${hasMoney}`);
                expect(hasMoney).to.be.true;
            });
        });

        it("Existe al menos un botón CTA de suscripción o contacto", () => {
            cy.wait(1500);
            cy.get("a, button", { timeout: 8000 })
                .filter(
                    ":contains('Suscri'), :contains('Empezar'), :contains('Contratar'), " +
                    ":contains('Obtener'), :contains('Plan'), :contains('Get'), :contains('Start'), " +
                    ":contains('Gratis'), :contains('Free')"
                )
                .should("have.length.greaterThan", 0);
        });

        it("Existen características (features) listadas por plan", () => {
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const hasFeatures = $body.find(
                    "ul li, [class*='feature'], [class*='benefit'], [class*='check']"
                ).length;
                cy.log(`Features/items encontrados: ${hasFeatures}`);
                expect(hasFeatures).to.be.greaterThan(0);
            });
        });
    });

    // ─── INTERACCIÓN CON PLANES ───────────────────────────────────────
    describe("Interacción con los planes", () => {

        it("Click en botón CTA de plan no redirige fuera de la app sin login", () => {
            cy.clearLocalStorage();
            cy.clearCookies();
            cy.reload();
            cy.wait(1500);

            cy.get("body").then(($body) => {
                const $ctaBtn = $body.find("a, button").filter(
                    ":contains('Empezar'), :contains('Suscri'), :contains('Contratar')"
                );

                if ($ctaBtn.length > 0) {
                    cy.wrap($ctaBtn.first()).click({ force: true });
                    cy.wait(1000);
                    cy.url().then((url) => {
                        cy.log(`URL después del CTA: ${url}`);
                        // Debe quedarse en la app (no saltar a URL externa sin pasar por auth)
                        expect(url).to.include("localhost:5173");
                    });
                } else {
                    cy.log(" No se encontró botón CTA en la página de pricing");
                }
            });
        });
    });
});
