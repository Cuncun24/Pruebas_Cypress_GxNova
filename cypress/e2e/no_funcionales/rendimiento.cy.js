/// <reference types="cypress" />

/**
 * PRUEBAS NO FUNCIONALES: Rendimiento
 *
 * Verifica tiempos de respuesta aceptables tanto del frontend
 * como del backend (API) de la aplicación GxNova.
 */

const API_URL = Cypress.env("apiUrl");

// Umbrales de tiempo máximos (en ms)
const TIEMPO_MAX_PAGINA = 5000; // 5 segundos para cargar una página
const TIEMPO_MAX_API    = 3000; // 3 segundos para una llamada API

describe(" No Funcionales - Rendimiento", () => {

    // ─── FRONTEND: TIEMPO DE CARGA DE PÁGINAS ────────────────────────
    describe("Tiempo de carga de páginas Frontend", () => {

        it(`Página de inicio '/' carga en menos de ${TIEMPO_MAX_PAGINA}ms`, () => {
            const start = Date.now();
            cy.visit("/");
            cy.get("body").should("be.visible").then(() => {
                const elapsed = Date.now() - start;
                cy.log(`⏱️ Tiempo de carga '/': ${elapsed}ms`);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_PAGINA);
            });
        });

        it(`Página '/servicios' carga en menos de ${TIEMPO_MAX_PAGINA}ms`, () => {
            const start = Date.now();
            cy.visit("/servicios");
            cy.get("body").should("be.visible").then(() => {
                const elapsed = Date.now() - start;
                cy.log(`⏱Tiempo de carga '/servicios': ${elapsed}ms`);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_PAGINA);
            });
        });

        it(`Página '/auth' carga en menos de ${TIEMPO_MAX_PAGINA}ms`, () => {
            const start = Date.now();
            cy.visit("/auth");
            cy.get("body").should("be.visible").then(() => {
                const elapsed = Date.now() - start;
                cy.log(`⏱Tiempo de carga '/auth': ${elapsed}ms`);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_PAGINA);
            });
        });

        it(`Página '/pricing' carga en menos de ${TIEMPO_MAX_PAGINA}ms`, () => {
            const start = Date.now();
            cy.visit("/pricing", { failOnStatusCode: false });
            cy.get("body").should("be.visible").then(() => {
                const elapsed = Date.now() - start;
                cy.log(` Tiempo de carga '/pricing': ${elapsed}ms`);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_PAGINA);
            });
        });
    });

    // ─── FRONTEND: PERFORMANCE TIMING ────────────────────────────────
    describe("Métricas de rendimiento del navegador (Performance API)", () => {

        it("La carga del '/' tiene tiempo de respuesta DNS + TCP < 2000ms", () => {
            cy.visit("/");
            cy.window().then((win) => {
                if (win.performance && win.performance.getEntriesByType) {
                    const nav = win.performance.getEntriesByType("navigation")[0];
                    if (nav) {
                        const dns = nav.domainLookupEnd - nav.domainLookupStart;
                        const tcp = nav.connectEnd - nav.connectStart;
                        const ttfb = nav.responseStart - nav.requestStart;
                        cy.log(`DNS: ${dns.toFixed(0)}ms | TCP: ${tcp.toFixed(0)}ms | TTFB: ${ttfb.toFixed(0)}ms`);
                        expect(dns + tcp).to.be.lessThan(2000);
                    } else {
                        cy.log(" No hay entradas de navigation en Performance API");
                    }
                } else {
                    cy.log(" Performance API no disponible en este entorno");
                }
            });
        });

        it("DOMContentLoaded en '/' es < 3000ms", () => {
            cy.visit("/");
            cy.window().then((win) => {
                if (win.performance && win.performance.getEntriesByType) {
                    const nav = win.performance.getEntriesByType("navigation")[0];
                    if (nav) {
                        const dcl = nav.domContentLoadedEventEnd - nav.fetchStart;
                        cy.log(` DOMContentLoaded: ${dcl.toFixed(0)}ms`);
                        expect(dcl).to.be.lessThan(3000);
                    }
                }
            });
        });
    });

    // ─── BACKEND: TIEMPO DE RESPUESTA DE API ─────────────────────────
    describe("Tiempo de respuesta de la API Backend", () => {

        it(`GET /api/trabajos responde en menos de ${TIEMPO_MAX_API}ms`, () => {
            const start = Date.now();
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos`,
            }).then((response) => {
                const elapsed = Date.now() - start;
                cy.log(`⏱GET /api/trabajos: ${elapsed}ms (status: ${response.status})`);
                expect(response.status).to.eq(200);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_API);
            });
        });

        it(`GET /api/categorias responde en menos de ${TIEMPO_MAX_API}ms`, () => {
            const start = Date.now();
            cy.request({
                method: "GET",
                url: `${API_URL}/api/categorias`,
            }).then((response) => {
                const elapsed = Date.now() - start;
                cy.log(`⏱ GET /api/categorias: ${elapsed}ms`);
                expect(response.status).to.eq(200);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_API);
            });
        });

        it(`POST /api/auth/login responde en menos de ${TIEMPO_MAX_API}ms`, () => {
            cy.fixture("usuarios").then((data) => {
                const start = Date.now();
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: {
                        correo: data.trabajador.email,
                        contrasena: data.trabajador.password,
                    },
                    failOnStatusCode: false,
                }).then((response) => {
                    const elapsed = Date.now() - start;
                    cy.log(`⏱POST /api/auth/login: ${elapsed}ms (status: ${response.status})`);
                    expect(elapsed).to.be.lessThan(TIEMPO_MAX_API);
                });
            });
        });

        it(`GET /api/habilidades responde en menos de ${TIEMPO_MAX_API}ms`, () => {
            const start = Date.now();
            cy.request({
                method: "GET",
                url: `${API_URL}/api/habilidades`,
            }).then((response) => {
                const elapsed = Date.now() - start;
                cy.log(`⏱GET /api/habilidades: ${elapsed}ms`);
                expect(response.status).to.eq(200);
                expect(elapsed).to.be.lessThan(TIEMPO_MAX_API);
            });
        });
    });
});
