/// <reference types="cypress" />

/*
 * PRUEBAS BACKEND: Autenticación (API)
 * Ruta base: http://localhost:4000/api/auth
 * Estas pruebas llaman directamente a la API REST del backend.
 * NO requieren que el frontend esté activo.
 */

const API_URL = Cypress.env("apiUrl");

describe("Backend - Autenticación", () => {
    // Llamo los usuarios de Fixture  
    let usuarios;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;
        });
    });

    // LOGIN 
    describe("POST /api/auth/login", () => {

        it("Login exitoso con credenciales válidas (Trabajador)", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    password: usuarios.trabajador.password,
                },
            }).then((response) => {
                expect(response.status).to.eq(200);
                expect(response.body).to.have.property("token");
                expect(response.body.token).to.be.a("string").and.not.be.empty;
                expect(response.body).to.have.property("usuario");
                expect(response.body.usuario).to.have.property("correo", usuarios.trabajador.email);
            });
        });

        it(" Login exitoso con credenciales válidas (Empleador)", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.empleador.email,
                    password: usuarios.empleador.password,
                },
            }).then((response) => {
                expect(response.status).to.eq(200);
                expect(response.body).to.have.property("token");
                expect(response.body.token).to.be.a("string").and.not.be.empty;
                expect(response.body).to.have.property("usuario");
                expect(response.body.usuario).to.have.property("correo", usuarios.empleador.email);
            });
        });

        it(" Login fallido con contraseña incorrecta", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    password: "contraseña_incorrecta_xyz",
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);
            });
        });

        it(" Login fallido con correo inexistente", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.credenciales_invalidas.email,
                    password: usuarios.credenciales_invalidas.password,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401]);
            });
        });

        it(" Login fallido sin cuerpo (campos vacíos)", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { 
                    correo: "", 
                    password: "" 
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 401, 422]);
            });
        });
    });

    // ACCESO PROTEGIDO SIN TOKEN 
    describe("Acceso a ruta protegida sin token", () => {

        it(" GET /api/usuarios/perfil sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/usuarios/perfil`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it(" GET /api/postulaciones sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/postulaciones`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

    });

    // LOGOUT 
    describe("POST /api/auth/logout", () => {

        it(" Logout exitoso", () => {

            // Login previo para obtener token
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    password: usuarios.trabajador.password,
                },
            }).then((loginResponse) => {

                const token = loginResponse.body.token;

                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/logout`,
                    headers: { Authorization: `Bearer ${token}` },
                }).then((response) => {
                    expect(response.status).to.be.oneOf([200, 204]);
                });
            });
        });

    });

    // SERVIDOR 
    describe("Salud del servidor", () => {

        it(" GET / → El servidor responde correctamente", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/`,
            }).then((response) => {
                expect(response.status).to.eq(200);
                expect(response.body).to.have.property("message");
            });
        });

        it(" Ruta inexistente → 404", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/ruta-que-no-existe`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(404);
            });
        });

    });
});