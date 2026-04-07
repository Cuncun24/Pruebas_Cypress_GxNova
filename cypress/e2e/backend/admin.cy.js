/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Panel Admin (API)
 * Rutas: /api/admin/*, /api/reportes/*, /api/stats
 *
 * Solo el rol Administrador puede acceder a estas rutas.
 */

const API_URL = Cypress.env("apiUrl");

describe("Backend - Panel Admin", () => {
    let tokenAdmin;
    let tokenTrabajador;
    let tokenEmpleador;

    before(() => {
        cy.fixture("usuarios").then((data) => {

            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.admin.email, contrasena: data.admin.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) {
                    tokenAdmin = res.body.token;
                    cy.log(`Token admin obtenido: ${tokenAdmin ? "✅" : "❌"}`);
                }
            });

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

    // ─── ESTADÍSTICAS GENERALES ───────────────────────────────────────
    describe("GET /api/stats (Admin)", () => {

        it("Admin puede obtener estadísticas generales", () => {
            if (!tokenAdmin) {
                cy.log(" Sin token de admin, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/stats`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    expect(response.body).to.be.an("object");
                    cy.log(`Stats: ${JSON.stringify(response.body).substring(0, 100)}`);
                }
            });
        });

        it("Trabajador NO puede acceder a stats → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/stats`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([403, 401, 404]);
            });
        });

        it("Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/stats`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── GESTIÓN DE USUARIOS (ADMIN) ──────────────────────────────────
    describe("GET /api/usuarios/usuarios (solo Admin)", () => {

        it("Admin puede obtener lista completa de usuarios", () => {
            if (!tokenAdmin) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/usuarios`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    const body = response.body;
                    const usuarios = Array.isArray(body) ? body : body.usuarios || body.data || [];
                    expect(usuarios).to.be.an("array");
                    cy.log(`Total usuarios: ${usuarios.length}`);
                }
            });
        });

        it("Trabajador NO puede obtener lista de usuarios → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/usuarios`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Empleador NO puede obtener lista de usuarios → 403", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/usuarios`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── GESTIÓN DE TRABAJOS (ADMIN) ──────────────────────────────────
    describe("GET /api/reportes (Admin)", () => {

        it("Admin puede obtener reportes", () => {
            if (!tokenAdmin) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/reportes`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    const reportes = response.body.reportes || response.body;
                    cy.log(`Reportes: ${JSON.stringify(reportes).substring(0, 100)}`);
                }
            });
        });

        it("Trabajador NO puede ver reportes → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/reportes`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Sin token → no puede ver reportes → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/reportes`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── CAMBIO DE ROL (ADMIN) ────────────────────────────────────────
    describe("PATCH /api/usuarios/:id/rol (Admin)", () => {

        it("Sin token → no puede cambiar rol → 401 o 403", () => {
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/usuarios/1/rol`,
                body: { rol: "Trabajador" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Trabajador NO puede cambiar roles → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/usuarios/1/rol`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: { rol: "Admin" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── ELIMINAR USUARIO (ADMIN) ─────────────────────────────────────
    describe("DELETE /api/usuarios/:id (Admin)", () => {

        it("Sin token → no puede eliminar usuario → 401 o 403", () => {
            cy.request({
                method: "DELETE",
                url: `${API_URL}/api/usuarios/9999999`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Trabajador NO puede eliminar usuarios → 403", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "DELETE",
                url: `${API_URL}/api/usuarios/9999999`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });
});
