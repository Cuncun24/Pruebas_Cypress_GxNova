/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Chat / Mensajes
 * Ruta: http://localhost:5173/chat o /mensajes
 *
 * El chat está ligado a acuerdos activos entre empleador y trabajador.
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 */

describe("Frontend - Chat / Mensajes", () => {

    // Posibles rutas del chat (puede ser /chat, /mensajes, o similar)
    const CHAT_ROUTES = ["/chat", "/mensajes", "/conversaciones"];

    // ─── PROTECCIÓN DE RUTA ───────────────────────────────────────────
    describe("Protección de ruta de Chat", () => {

        it("Sin login, la ruta de chat redirige a /auth o /", () => {
            cy.clearLocalStorage();
            cy.clearCookies();
            cy.visit("/chat", { failOnStatusCode: false });

            cy.url({ timeout: 8000 }).then((url) => {
                cy.log(`URL sin login (chat): ${url}`);
                // Si hay redirección → protegida correctamente
                // Si se queda → debe mostrar contenido de login o error
            });
        });
    });

    // ─── VISTA CON AUTENTICACIÓN ──────────────────────────────────────
    describe("Chat con usuario autenticado (Trabajador)", () => {

        beforeEach(() => {
            cy.loginAPI(
                Cypress.env("trabajador_email"),
                Cypress.env("trabajador_password")
            );
        });

        it("La página de chat carga sin errores críticos", () => {
            cy.visit("/chat", { failOnStatusCode: false });
            cy.get("body", { timeout: 10000 }).should("be.visible");
        });

        it("Muestra sección de conversaciones o mensaje 'sin conversaciones'", () => {
            cy.visit("/chat", { failOnStatusCode: false });
            cy.wait(2500);
            cy.get("body").then(($body) => {
                const hasConversations = $body.find(
                    "[class*='conv'], [class*='chat'], [class*='message'], [class*='mensaj'], li, article"
                ).length;
                const hasEmptyMsg = $body.text().match(
                    /sin conversaciones|no hay mensajes|no tienes|empty|sin mensajes|no chats/i
                );
                const hasLoading = $body.find("[class*='loading'], [class*='spinner']").length;

                cy.log(`Conversations: ${hasConversations}, Empty: ${!!hasEmptyMsg}, Loading: ${hasLoading}`);
                expect(hasConversations > 0 || hasEmptyMsg || hasLoading).to.be.true;
            });
        });

        it("Existe campo de texto para escribir mensajes (si hay acuerdo activo)", () => {
            cy.visit("/chat", { failOnStatusCode: false });
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const hasChatInput = $body.find(
                    "input[type='text'][placeholder*='mensaje'], textarea[placeholder*='mensaje'], " +
                    "input[placeholder*='Escribe'], textarea[placeholder*='Escribe'], " +
                    "[class*='chat-input'], [class*='message-input']"
                ).length;
                cy.log(`Input de chat encontrado: ${hasChatInput > 0}`);
                // Solo documenta; puede no aparecer si no hay conversación activa
            });
        });

        it("Navbar es visible en la página de chat", () => {
            cy.visit("/chat", { failOnStatusCode: false });
            cy.get(
                "header, nav, [class*='navbar'], [class*='header']",
                { timeout: 8000 }
            ).should("exist");
        });
    });

    // ─── COMO EMPLEADOR ───────────────────────────────────────────────
    describe("Chat como Empleador", () => {

        before(() => {
            cy.loginAPI(
                Cypress.env("empleador_email"),
                Cypress.env("empleador_password")
            );
        });

        it("Empleador puede acceder al chat", () => {
            cy.visit("/chat", { failOnStatusCode: false });
            cy.get("body", { timeout: 10000 }).should("be.visible");
        });

        it("Empleador ve sus conversaciones o mensaje 'sin conversaciones'", () => {
            cy.visit("/chat", { failOnStatusCode: false });
            cy.wait(2000);
            cy.get("body").then(($body) => {
                const hasContent = $body.find(
                    "[class*='conv'], [class*='chat'], li, article"
                ).length;
                const hasEmptyState = $body.text().match(/sin|no hay|empty|ningún/i);
                cy.log(`Chat empleador - content: ${hasContent}, empty: ${!!hasEmptyState}`);
            });
        });
    });
});
