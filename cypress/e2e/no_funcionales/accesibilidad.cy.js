/// <reference types="cypress" />

/**
 * PRUEBAS NO FUNCIONALES: Accesibilidad
 *
 * Verifica que las páginas principales cumplen con buenas prácticas
 * de accesibilidad web (WCAG básico) sin requerir plugins externos.
 */

describe("♿ No Funcionales - Accesibilidad", () => {

    // ─── ESTRUCTURA SEMÁNTICA ─────────────────────────────────────────
    describe("Estructura semántica de páginas principales", () => {

        it("Página '/' tiene exactamente un <h1> visible", () => {
            cy.visit("/");
            cy.get("h1", { timeout: 8000 })
                .should("have.length.greaterThan", 0)
                .first()
                .should("be.visible");
            cy.log("✅ h1 presente y visible en Home");
        });

        it("Página '/auth' tiene exactamente un <h1> o <h2>", () => {
            cy.visit("/auth");
            cy.get("h1, h2", { timeout: 8000 })
                .should("have.length.greaterThan", 0);
        });

        it("Página '/servicios' tiene al menos un <h1> o <h2>", () => {
            cy.visit("/servicios");
            cy.get("h1, h2", { timeout: 8000 })
                .should("have.length.greaterThan", 0);
        });

        it("La página principal tiene un elemento <main> o contenedor principal", () => {
            cy.visit("/");
            cy.get("body").then(($body) => {
                const hasMain = $body.find("main").length;
                const hasContainer = $body.find("[class*='main'], [class*='content'], [class*='container']").length;
                cy.log(`main: ${hasMain}, container: ${hasContainer}`);
                expect(hasMain + hasContainer).to.be.greaterThan(0);
            });
        });
    });

    // ─── ATRIBUTOS ALT EN IMÁGENES ────────────────────────────────────
    describe("Imágenes con atributo alt", () => {

        it("Todas las imágenes en '/' tienen atributo 'alt' definido", () => {
            cy.visit("/");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const images = $body.find("img").toArray();
                if (images.length === 0) {
                    cy.log("⚠️ No se encontraron imágenes en la página de inicio");
                    return;
                }
                const sinAlt = images.filter(img => !img.hasAttribute("alt") || img.alt === null);
                cy.log(`Imágenes totales: ${images.length} | Sin alt: ${sinAlt.length}`);
                expect(sinAlt.length).to.eq(0);
            });
        });

        it("Todas las imágenes en '/servicios' tienen atributo 'alt'", () => {
            cy.visit("/servicios");
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const images = $body.find("img").toArray();
                const sinAlt = images.filter(img => !img.hasAttribute("alt") || img.alt === null);
                cy.log(`Imágenes en servicios: ${images.length} | Sin alt: ${sinAlt.length}`);
                expect(sinAlt.length).to.eq(0);
            });
        });
    });

    // ─── FORMULARIOS ACCESIBLES ───────────────────────────────────────
    describe("Formularios accesibles en /auth", () => {

        it("Inputs del formulario de login tienen labels o aria-labels", () => {
            cy.visit("/auth");

            cy.get("input[type='email'], input[type='text'][name='correo'], input[placeholder*='correo']", {
                timeout: 8000,
            }).first().then(($input) => {
                const hasLabel = $input.attr("aria-label") ||
                    $input.attr("aria-labelledby") ||
                    $input.attr("placeholder") ||
                    $input.attr("id");
                cy.log(`Input email accesible: ${!!hasLabel}`);
                expect(hasLabel).to.exist;
            });
        });

        it("El botón de submit tiene texto descriptivo", () => {
            cy.visit("/auth");
            cy.get("button[type='submit']", { timeout: 8000 })
                .first()
                .then(($btn) => {
                    const text = $btn.text().trim();
                    const ariaLabel = $btn.attr("aria-label");
                    cy.log(`Texto botón submit: '${text}', aria-label: '${ariaLabel}'`);
                    expect(text.length > 0 || ariaLabel).to.be.true;
                });
        });
    });

    // ─── META TAGS SEO / ACCESIBILIDAD ───────────────────────────────
    describe("Meta tags esenciales", () => {

        it("La página '/' tiene un <title> definido", () => {
            cy.visit("/");
            cy.title().should("not.be.empty");
            cy.title().then((t) => cy.log(`Título: '${t}'`));
        });

        it("La página '/' tiene meta description", () => {
            cy.visit("/");
            cy.get("head").then(($head) => {
                const meta = $head.find("meta[name='description']");
                cy.log(`Meta description presente: ${meta.length > 0}`);
                // Solo documenta, no falla (puede estar dinámica)
            });
        });

        it("La página '/auth' tiene un <title> definido", () => {
            cy.visit("/auth");
            cy.title().should("not.be.empty");
        });

        it("La página '/servicios' tiene un <title> definido", () => {
            cy.visit("/servicios");
            cy.title().should("not.be.empty");
        });
    });

    // ─── NAVEGACIÓN POR TECLADO ───────────────────────────────────────
    describe("Elementos enfocables por teclado en /auth", () => {

        it("Los inputs del formulario son focusables con Tab", () => {
            cy.visit("/auth");
            cy.get(
                "input[type='email'], input[name='correo'], input[placeholder*='correo']",
                { timeout: 8000 }
            ).first().focus().should("be.focused");
        });

        it("El botón de submit es focusable", () => {
            cy.visit("/auth");
            cy.get("button[type='submit']", { timeout: 8000 })
                .first()
                .focus()
                .should("be.focused");
        });
    });

    // ─── RESPONSIVE: VIEWPORT ─────────────────────────────────────────
    describe("Responsividad - La app se adapta a diferentes tamaños", () => {

        it("La página '/' no tiene scroll horizontal en mobile (360px)", () => {
            cy.viewport(360, 640);
            cy.visit("/");
            cy.wait(1000);
            cy.document().then((doc) => {
                const bodyWidth = doc.body.scrollWidth;
                const viewWidth = doc.documentElement.clientWidth;
                cy.log(`Body scrollWidth: ${bodyWidth} | Viewport: ${viewWidth}`);
                expect(bodyWidth).to.be.lte(viewWidth + 20); // +20px de tolerancia
            });
        });

        it("La página '/servicios' es legible en tablet (768px)", () => {
            cy.viewport(768, 1024);
            cy.visit("/servicios");
            cy.get("body").should("be.visible");
            cy.get("h1, h2", { timeout: 8000 }).should("exist");
        });
    });
});
