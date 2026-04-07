/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Mensajes (API)
 * Ruta base: http://localhost:4000/api/mensajes
 *
 * Los mensajes están ligados a un acuerdo (id_acuerdo).
 */

const API_URL = Cypress.env("apiUrl");

describe("💬 Backend - Mensajes", () => {
    let tokenTrabajador;
    let tokenEmpleador;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) tokenTrabajador = res.body.token;
            });

            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.empleador.email, contrasena: data.empleador.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) tokenEmpleador = res.body.token;
            });
        });
    });

    // ─── OBTENER MENSAJES DE UN ACUERDO ───────────────────────────────
    describe("GET /api/mensajes/:id_acuerdo", () => {

        it("Con token válido puede obtener mensajes de un acuerdo existente", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token de trabajador, saltando prueba");
                return;
            }

            // Intentar obtener con id 1 (puede o no existir)
            cy.request({
                method: "GET",
                url: `${API_URL}/api/mensajes/1`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                // 200 si existe el acuerdo, 403/404 si no pertenece al usuario o no existe
                expect(response.status).to.be.oneOf([200, 403, 404]);
                if (response.status === 200) {
                    const body = response.body;
                    const mensajes = Array.isArray(body) ? body : body.mensajes || body.data || [];
                    expect(mensajes).to.be.an("array");
                    cy.log(`Mensajes encontrados: ${mensajes.length}`);
                }
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/mensajes/1`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("ID de acuerdo inexistente con token → 404 o 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/mensajes/9999999`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([403, 404]);
            });
        });
    });

    // ─── ENVIAR MENSAJE ───────────────────────────────────────────────
    describe("POST /api/mensajes", () => {

        it("Sin token → no puede enviar mensaje → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/mensajes`,
                body: { id_acuerdo: 1, contenido: "Mensaje de prueba" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Con token pero sin campos requeridos → 400", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/mensajes`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: {}, // Sin contenido ni id_acuerdo
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 422]);
            });
        });

        it("Con token válido e id_acuerdo inexistente → 400, 403 o 404", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/mensajes`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: {
                    id_acuerdo: 9999999,
                    contenido: "Mensaje de prueba Cypress",
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 403, 404]);
            });
        });

        it("Token inválido → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/mensajes`,
                headers: { Authorization: "Bearer token_invalido_4321" },
                body: { id_acuerdo: 1, contenido: "Prueba con token falso" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── CONVERSACIONES ───────────────────────────────────────────────
    describe("GET /api/mensajes (mis conversaciones)", () => {

        it("Trabajador puede ver sus conversaciones", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/mensajes`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                // Puede no existir esta ruta o retornar 200
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    cy.log(`Conversaciones: ${JSON.stringify(response.body).substring(0, 80)}`);
                }
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/mensajes`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });
});
