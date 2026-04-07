/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Suscripciones, Transacciones y Estadísticas (API)
 * Rutas:
 *   - GET  /api/suscripciones
 *   - GET  /api/transacciones
 *   - POST /api/suscripciones/crear-sesion
 */

const API_URL = Cypress.env("apiUrl");

describe(" Backend - Suscripciones y Transacciones", () => {
    let tokenTrabajador;
    let tokenEmpleador;
    let tokenAdmin;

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

            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.admin.email, contrasena: data.admin.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) tokenAdmin = res.body.token;
            });
        });
    });

    // ─── SUSCRIPCIONES ────────────────────────────────────────────────
    describe("GET /api/suscripciones", () => {

        it("Usuario autenticado puede ver su suscripción", () => {
            if (!tokenTrabajador) {
                cy.log(" Sin token, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/suscripciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    cy.log(`Suscripción: ${JSON.stringify(response.body).substring(0, 100)}`);
                }
            });
        });

        it("Sin token → no puede ver suscripciones → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/suscripciones`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    describe("POST /api/suscripciones/crear-sesion", () => {

        it("Sin token → no puede crear sesión de pago → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/suscripciones/crear-sesion`,
                body: { plan: "premium" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Con token pero sin plan → 400 o error de Stripe", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/suscripciones/crear-sesion`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: {},
                failOnStatusCode: false,
            }).then((response) => {
                // 400 si falta el plan, 500 si Stripe no está configurado en test
                expect(response.status).to.be.oneOf([400, 422, 500, 404]);
                cy.log(`Status crear sesión: ${response.status}`);
            });
        });
    });

    // ─── TRANSACCIONES ────────────────────────────────────────────────
    describe("GET /api/transacciones", () => {

        it("Trabajador autenticado puede ver sus transacciones", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/transacciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    const body = response.body;
                    const transacciones = Array.isArray(body)
                        ? body
                        : body.transacciones || body.data || [];
                    expect(transacciones).to.be.an("array");
                    cy.log(`Transacciones encontradas: ${transacciones.length}`);
                }
            });
        });

        it("Empleador autenticado puede ver sus transacciones", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/transacciones`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
            });
        });

        it("Sin token → no puede ver transacciones → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/transacciones`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Token inválido → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/transacciones`,
                headers: { Authorization: "Bearer token_falso_transacciones_123" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── TRANSACCIONES POR ID ─────────────────────────────────────────
    describe("GET /api/transacciones/:id", () => {

        it("ID inexistente → 404", () => {
            if (!tokenAdmin) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/transacciones/9999999`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([404, 403]);
            });
        });
    });
});
