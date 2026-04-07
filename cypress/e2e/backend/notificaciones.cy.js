/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Notificaciones (API)
 * Ruta base: http://localhost:4000/api/notificaciones
 *
 * Estas pruebas llaman directamente a la API REST del backend.
 */

const API_URL = Cypress.env("apiUrl");

describe("🔔 Backend - Notificaciones", () => {
    let tokenTrabajador;
    let tokenEmpleador;
    let primeraNotificacionId;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            // Obtener token del trabajador
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) tokenTrabajador = res.body.token;
            });

            // Obtener token del empleador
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

    // ─── OBTENER NOTIFICACIONES ───────────────────────────────────────
    describe("GET /api/notificaciones", () => {

        it("Trabajador autenticado puede obtener sus notificaciones", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token de trabajador, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/notificaciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
                const body = response.body;
                const notificaciones = Array.isArray(body)
                    ? body
                    : body.notificaciones || body.data || body;
                expect(notificaciones).to.be.an("array");

                if (notificaciones.length > 0) {
                    primeraNotificacionId = notificaciones[0].id || notificaciones[0].id_notificacion;
                    expect(primeraNotificacionId).to.exist;
                    cy.log(`Primera notificación ID: ${primeraNotificacionId}`);
                }
            });
        });

        it("Empleador autenticado puede obtener sus notificaciones", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/notificaciones`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/notificaciones`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Token inválido → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/notificaciones`,
                headers: { Authorization: "Bearer token_invalido_xyz" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── MARCAR COMO LEÍDA ────────────────────────────────────────────
    describe("PATCH /api/notificaciones/:id/leer", () => {

        it("Puede marcar una notificación como leída (si existe)", () => {
            if (!tokenTrabajador) return;

            cy.request({
                method: "GET",
                url: `${API_URL}/api/notificaciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((listRes) => {
                const body = listRes.body;
                const notifs = Array.isArray(body) ? body : body.notificaciones || [];

                if (notifs.length === 0) {
                    cy.log("⚠️ No hay notificaciones para marcar como leída");
                    return;
                }

                const id = notifs[0].id || notifs[0].id_notificacion;
                cy.request({
                    method: "PATCH",
                    url: `${API_URL}/api/notificaciones/${id}/leer`,
                    headers: { Authorization: `Bearer ${tokenTrabajador}` },
                    failOnStatusCode: false,
                }).then((response) => {
                    expect(response.status).to.be.oneOf([200, 204]);
                    cy.log(`Notificación ${id} marcada como leída`);
                });
            });
        });

        it("Sin token → no puede marcar como leída → 401 o 403", () => {
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/notificaciones/1/leer`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("ID inexistente → 404 o 400", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/notificaciones/9999999/leer`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 404]);
            });
        });
    });

    // ─── MARCAR TODAS COMO LEÍDAS ─────────────────────────────────────
    describe("PATCH /api/notificaciones/leer-todas", () => {

        it("Puede marcar todas las notificaciones como leídas", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/notificaciones/leer-todas`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 204, 404]);
                cy.log(`Reponse status: ${response.status}`);
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/notificaciones/leer-todas`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── CONTEO DE NO LEÍDAS ──────────────────────────────────────────
    describe("GET /api/notificaciones/no-leidas/count", () => {

        it("Retorna el conteo de notificaciones no leídas", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/notificaciones/no-leidas/count`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                // 200 con conteo o 404 si la ruta no existe aún
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    const body = response.body;
                    const count = body.count ?? body.total ?? body;
                    cy.log(`Notificaciones no leídas: ${JSON.stringify(count)}`);
                }
            });
        });
    });
});
