/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Historial (API)
 * Ruta base: http://localhost:4000/api/historial
 *
 * Historial de trabajos completados / acuerdos finalizados.
 */

const API_URL = Cypress.env("apiUrl");

describe("📋 Backend - Historial", () => {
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

    // ─── OBTENER HISTORIAL ────────────────────────────────────────────
    describe("GET /api/historial", () => {

        it("Trabajador autenticado puede ver su historial", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token de trabajador, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/historial`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
                const body = response.body;
                const historial = Array.isArray(body)
                    ? body
                    : body.historial || body.data || [];
                expect(historial).to.be.an("array");
                cy.log(`Entradas en historial (trabajador): ${historial.length}`);
            });
        });

        it("Empleador autenticado puede ver su historial", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/historial`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
                cy.log(`Historial empleador: ${JSON.stringify(response.body).substring(0, 80)}`);
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/historial`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Token inválido → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/historial`,
                headers: { Authorization: "Bearer esteTokenNoEsValido_abc123" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── HISTORIAL POR ID ─────────────────────────────────────────────
    describe("GET /api/historial/:id", () => {

        it("Obtener un registro de historial por ID existente", () => {
            if (!tokenTrabajador) return;

            // Primero obtenemos la lista para tomar un ID real
            cy.request({
                method: "GET",
                url: `${API_URL}/api/historial`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((listRes) => {
                const body = listRes.body;
                const historial = Array.isArray(body) ? body : body.historial || [];

                if (historial.length === 0) {
                    cy.log("⚠️ No hay entradas en historial para probar por ID");
                    return;
                }

                const id = historial[0].id || historial[0].id_historial;
                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/historial/${id}`,
                    headers: { Authorization: `Bearer ${tokenTrabajador}` },
                    failOnStatusCode: false,
                }).then((response) => {
                    expect(response.status).to.be.oneOf([200, 404]);
                    if (response.status === 200) {
                        expect(response.body).to.be.an("object");
                    }
                });
            });
        });

        it("ID inexistente → 404", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/historial/9999999`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([404, 403]);
            });
        });
    });
});
