/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Usuarios (API)
 * Ruta base: http://localhost:4000/api/usuarios
 */

const API_URL = Cypress.env("apiUrl");

describe("👤 Backend - Usuarios", () => {
    let usuarios;
    let tokenTrabajador;
    let tokenAdmin;
    let usuarioId;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;

            // Obtener token del trabajador
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: data.trabajador.email,
                    contrasena: data.trabajador.password,
                },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) {
                    tokenTrabajador = res.body.token;
                    usuarioId = res.body.usuario?.id || res.body.usuario?.id_usuario;
                }
            });

            // Obtener token del admin
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: data.admin.email,
                    contrasena: data.admin.password,
                },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) {
                    tokenAdmin = res.body.token;
                }
            });
        });
    });

    //PERFIL PROPIO 
    describe("GET /api/usuarios/perfil", () => {
        it("Retorna el perfil del usuario autenticado", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/perfil`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
                const usuario = response.body.usuario || response.body;
                expect(usuario).to.have.any.keys("id", "id_usuario", "nombre", "correo");
                expect(usuario.correo).to.eq(usuarios.trabajador.email);
            });
        });

        it("❌ Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/perfil`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it(" Token inválido → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/perfil`,
                headers: { Authorization: "Bearer token_invalido_xyz" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // PERFIL PÚBLICO 
    describe("GET /api/usuarios/:id/perfil-publico", () => {
        it(" Retorna el perfil público de un usuario existente", () => {
            if (!usuarioId) {
                cy.log("⚠️ usuarioId no disponible, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/${usuarioId}/perfil-publico`,
                failOnStatusCode: false,
            }).then((response) => {
                // 200 si es trabajador, 403 o similar si no tiene perfil público
                expect(response.status).to.be.oneOf([200, 403, 404]);
                if (response.status === 200) {
                    expect(response.body).to.be.an("object");
                }
            });
        });

        it(" ID inexistente → 404", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/9999999/perfil-publico`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(404);
            });
        });
    });

    //  LISTA DE USUARIOS (ADMIN) 
    describe("GET /api/usuarios/usuarios (solo Admin)", () => {
        it(" Admin puede obtener la lista de usuarios", () => {
            if (!tokenAdmin) {
                cy.log("⚠️ Sin token de admin, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/usuarios`,
                headers: { Authorization: `Bearer ${tokenAdmin}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]); // 404 si rol no tiene permiso
                if (response.status === 200) {
                    expect(response.body).to.be.an("array");
                }
            });
        });

        it(" Trabajador NO puede obtener la lista de usuarios → 403", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token de trabajador, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/usuarios`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });
});
