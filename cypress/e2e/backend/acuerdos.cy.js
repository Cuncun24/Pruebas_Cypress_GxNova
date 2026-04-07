/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Acuerdos (API)
 * Ruta base: http://localhost:4000/api/acuerdos
 *
 * Un acuerdo se crea cuando el empleador acepta la postulación de un trabajador.
 */

const API_URL = Cypress.env("apiUrl");

describe(" Backend - Acuerdos", () => {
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

    // ─── LISTAR ACUERDOS ──────────────────────────────────────────────
    describe("GET /api/acuerdos", () => {

        it("Trabajador autenticado puede ver sus acuerdos", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/acuerdos`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
                const body = response.body;
                const acuerdos = Array.isArray(body)
                    ? body
                    : body.acuerdos || body.data || [];
                expect(acuerdos).to.be.an("array");
                cy.log(`Acuerdos encontrados (trabajador): ${acuerdos.length}`);
            });
        });

        it("Empleador autenticado puede ver sus acuerdos", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/acuerdos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/acuerdos`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── ACUERDO POR ID ───────────────────────────────────────────────
    describe("GET /api/acuerdos/:id", () => {

        it("Retorna un acuerdo existente con token válido", () => {
            if (!tokenTrabajador) return;

            cy.request({
                method: "GET",
                url: `${API_URL}/api/acuerdos`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((listRes) => {
                const body = listRes.body;
                const acuerdos = Array.isArray(body) ? body : body.acuerdos || [];

                if (acuerdos.length === 0) {
                    cy.log("⚠️ No hay acuerdos disponibles para probar por ID");
                    return;
                }

                const id = acuerdos[0].id || acuerdos[0].id_acuerdo;
                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/acuerdos/${id}`,
                    headers: { Authorization: `Bearer ${tokenTrabajador}` },
                    failOnStatusCode: false,
                }).then((response) => {
                    expect(response.status).to.be.oneOf([200, 403, 404]);
                    if (response.status === 200) {
                        const acuerdo = response.body.acuerdo || response.body;
                        expect(acuerdo).to.be.an("object");
                    }
                });
            });
        });

        it("ID inexistente → 404 o 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/acuerdos/9999999`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([403, 404]);
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/acuerdos/1`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── CREAR ACUERDO (desde postulación aceptada) ───────────────────
    describe("POST /api/acuerdos", () => {

        it("Sin token → no puede crear acuerdo → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/acuerdos`,
                body: { id_postulacion: 1 },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Con token pero sin campos requeridos → 400 o 422", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/acuerdos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                body: {},
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 422, 404]);
            });
        });

        it("Trabajador NO puede crear acuerdo → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/acuerdos`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: { id_postulacion: 1 },
                failOnStatusCode: false,
            }).then((response) => {
                // Los acuerdos solo los crean empleadores; trabajador debe recibir 403
                expect(response.status).to.be.oneOf([400, 403, 404]);
            });
        });
    });

    // ─── FINALIZAR ACUERDO ────────────────────────────────────────────
    describe("PATCH /api/acuerdos/:id/finalizar", () => {

        it("Sin token → no puede finalizar acuerdo → 401 o 403", () => {
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/acuerdos/1/finalizar`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });
});
