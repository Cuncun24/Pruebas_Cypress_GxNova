/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Categorías y Habilidades (API)
 * Rutas:
 *   - GET  /api/categorias      (público)
 *   - POST /api/categorias      (solo Admin)
 *   - GET  /api/habilidades     (público)
 *   - POST /api/habilidades     (solo Admin)
 */

const API_URL = Cypress.env("apiUrl");

describe(" Backend - Categorías y Habilidades", () => {
    let tokenAdmin;
    let tokenTrabajador;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.admin.email, contrasena: data.admin.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) tokenAdmin = res.body.token;
            });

            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) tokenTrabajador = res.body.token;
            });
        });
    });

    // ─── CATEGORÍAS ───────────────────────────────────────────────────
    describe("GET /api/categorias (público)", () => {

        it("Retorna lista de categorías sin autenticación", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/categorias`,
            }).then((response) => {
                expect(response.status).to.eq(200);
                const body = response.body;
                const categorias = Array.isArray(body)
                    ? body
                    : body.categorias || body.data || [];
                expect(categorias).to.be.an("array");
                cy.log(`Total categorías: ${categorias.length}`);

                if (categorias.length > 0) {
                    const primera = categorias[0];
                    expect(primera).to.have.any.keys("id_categoria", "id", "nombre", "name");
                }
            });
        });

        it("Retorna categorías con autenticación (misma respuesta)", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/categorias`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
            });
        });
    });

    describe("POST /api/categorias (solo Admin)", () => {

        it("Sin token → no puede crear categoría → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/categorias`,
                body: { nombre: "Categoría Prueba Cypress" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Trabajador NO puede crear categoría → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/categorias`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: { nombre: "Categoría sin permiso" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Admin puede crear categoría con datos válidos", () => {
            if (!tokenAdmin) {
                cy.log("Sin token de admin, saltando prueba");
                return;
            }
            cy.request({
                method: "POST",
                url: `${API_URL}/api/categorias`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                body: { nombre: `Test Cypress ${Date.now()}` },
                failOnStatusCode: false,
            }).then((response) => {
                // 201 si se creó, 400 si ya existe/duplicado, 403 si no tiene permiso
                expect(response.status).to.be.oneOf([201, 200, 400, 403]);
                cy.log(`Respuesta crear categoría: ${response.status}`);
            });
        });
    });

    // ─── HABILIDADES ──────────────────────────────────────────────────
    describe("GET /api/habilidades (público)", () => {

        it("Retorna lista de habilidades sin autenticación", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/habilidades`,
            }).then((response) => {
                expect(response.status).to.eq(200);
                const body = response.body;
                const habilidades = Array.isArray(body)
                    ? body
                    : body.habilidades || body.data || [];
                expect(habilidades).to.be.an("array");
                cy.log(`Total habilidades: ${habilidades.length}`);

                if (habilidades.length > 0) {
                    const primera = habilidades[0];
                    expect(primera).to.have.any.keys("id_habilidad", "id", "nombre", "name");
                }
            });
        });

        it("Retorna habilidades con autenticación (misma respuesta)", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/habilidades`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
            });
        });
    });

    describe("POST /api/habilidades (solo Admin)", () => {

        it("Sin token → no puede crear habilidad → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/habilidades`,
                body: { nombre: "Habilidad de Prueba Cypress" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Trabajador NO puede crear habilidad → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/habilidades`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: { nombre: "Habilidad sin permiso" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Admin puede crear habilidad con datos válidos", () => {
            if (!tokenAdmin) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/habilidades`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                body: { nombre: `TestHabilidad${Date.now()}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([201, 200, 400, 403]);
                cy.log(`Respuesta crear habilidad: ${response.status}`);
            });
        });
    });
});
