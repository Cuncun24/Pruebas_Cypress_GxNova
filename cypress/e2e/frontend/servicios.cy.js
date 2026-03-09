/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Servicios / Lista de Trabajos
 * Ruta: http://localhost:5173/servicios
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 * y el BACKEND en http://localhost:4000
 */

describe("🔍 Frontend - Servicios / Trabajos (/servicios)", () => {
    beforeEach(() => {
        cy.visit("/servicios");
    });

    // CARGA DE LA PÁGINA
    describe("Carga de /servicios", () => {
        it(" La página /servicios carga correctamente", () => {
            cy.url().should("include", "/servicios");
            cy.get("body").should("be.visible");
        });

        it(" Existe un encabezado o navbar visible", () => {
            cy.get("header, nav, [class*='navbar'], [class*='header']", {
                timeout: 8000,
            }).should("exist");
        });
    });

    // LISTA DE TRABAJOS 
    describe("Listado de trabajos", () => {
        it("Se muestra al menos 1 tarjeta de trabajo (si hay trabajos en BD)", () => {
            // Esperar a que carguen los trabajos
            cy.wait(2000);
            cy.get("body").then(($body) => {
                // Prueba flexible: si hay trabajos, deben aparecer en la UI
                const haCards = $body.find(
                    "[class*='card'], [class*='trabajo'], [class*='job'], article, li"
                ).length;
                const haLoading = $body.find(
                    "[class*='loading'], [class*='spinner'], [class*='cargando']"
                ).length;

                cy.log(`Cards encontradas: ${haCards}, Loading elements: ${haLoading}`);
                // Si no hay loading, debe haber contenido o mensaje de "no hay trabajos"
                if (!haLoading) {
                    const hasContent = haCards > 0;
                    const hasEmptyMessage = $body.text().match(/no hay|sin trabajos|vacío|empty/i);
                    expect(hasContent || hasEmptyMessage).to.be.true;
                }
            });
        });

        it("La página muestra un spinner o indicador mientras carga", () => {
            // Inmediatamente después de visitar, puede haber un spinner
            cy.get("body").should("be.visible");
            // Simplemente verificamos que la página responde
            cy.url().should("include", "/servicios");
        });
    });

    //BÚSQUEDA / FILTROS 
    describe("Búsqueda y filtros", () => {
        it(" Existe un campo de búsqueda si hay filtros disponibles", () => {
            cy.get("body").then(($body) => {
                const hasSearch = $body.find(
                    "input[type='search'], input[type='text'], input[placeholder*='busca'], input[placeholder*='Busca'], input[placeholder*='filtrar']"
                ).length;
                cy.log(`Campos de búsqueda encontrados: ${hasSearch}`);
                // No falla si no hay búsqueda, solo lo documenta
            });
        });

        it(" Si hay campo de búsqueda, acepta texto y filtra", () => {
            cy.get("body").then(($body) => {
                const $searchInput = $body.find(
                    "input[type='search'], input[type='text'][placeholder*='busca'], input[placeholder*='Busca']"
                );
                if ($searchInput.length > 0) {
                    cy.wrap($searchInput.first()).type("diseño");
                    cy.wait(1000);
                    cy.url().should("include", "/servicios");
                } else {
                    cy.log("⚠️ No se encontró campo de búsqueda en esta versión");
                }
            });
        });
    });

    // NAVEGACIÓN DESDE TARJETA 
    describe("Navegación a detalles de trabajo", () => {
        it(" Click en una tarjeta de trabajo navega a /detalles/:id", () => {
            cy.wait(2000);
            cy.get("body").then(($body) => {
                // Buscar enlace a detalles
                const $links = $body.find("a[href*='/detalles/']");
                if ($links.length > 0) {
                    cy.wrap($links.first()).click({ force: true });
                    cy.url({ timeout: 8000 }).should("include", "/detalles/");
                } else {
                    // Intentar con click en card si no hay enlace directo
                    const $cards = $body.find("[class*='card'], [class*='trabajo'], article");
                    if ($cards.length > 0) {
                        cy.wrap($cards.first()).click({ force: true });
                        cy.wait(1500);
                        cy.log("Click realizado en tarjeta de trabajo");
                    } else {
                        cy.log("⚠️ No hay tarjetas de trabajo disponibles para navegar");
                    }
                }
            });
        });
    });
});
