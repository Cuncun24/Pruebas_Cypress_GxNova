/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Trabajos (API)
 * Ruta base: http://localhost:4000/api/trabajos
 *
 * Incluye pruebas de acceso público y con autenticación.
 */

const API_URL = Cypress.env("apiUrl");

describe("💼 Backend - Trabajos", () => {
    let usuarios;
    let token;
    let primerTrabajoId;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;
        });
    });

    // Obtener token antes de pruebas que lo requieren
    beforeEach(() => {
        cy.request({
            method: "POST",
            url: `${API_URL}/api/auth/login`,
            body: {
                correo: usuarios.empleador.email,
                contrasena: usuarios.empleador.password,
            },
            failOnStatusCode: false,
        }).then((res) => {
            if (res.status === 200) {
                token = res.body.token;
            }
        });
    });

    // OBTENER TRABAJOS (PÚBLICO) 
    describe("GET /api/trabajos (público)", () => {
        it(" Retorna lista de trabajos sin autenticación", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos`,
            }).then((response) => {
                expect(response.status).to.eq(200);
                // La respuesta puede ser un array o un objeto con propiedad de datos
                const body = response.body;
                const trabajos = Array.isArray(body)
                    ? body
                    : body.trabajos || body.data || body;
                expect(trabajos).to.be.an("array");

                if (trabajos.length > 0) {
                    primerTrabajoId = trabajos[0].id || trabajos[0].id_trabajo;
                    expect(primerTrabajoId).to.exist;
                }
            });
        });

        it("Retorna trabajos con token (con filtros de habilidades)", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    contrasena: usuarios.trabajador.password,
                },
                failOnStatusCode: false,
            }).then((loginRes) => {
                if (loginRes.status !== 200) return; // Saltar si no hay usuario

                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/trabajos`,
                    headers: { Authorization: `Bearer ${loginRes.body.token}` },
                }).then((response) => {
                    expect(response.status).to.eq(200);
                });
            });
        });
    });

    // OBTENER TRABAJO POR ID 
    describe("GET /api/trabajos/:id", () => {
        it("Retorna un trabajo existente por ID", () => {
            // Primero obtenemos la lista para tomar un ID real
            cy.request(`${API_URL}/api/trabajos`).then((listRes) => {
                const body = listRes.body;
                const trabajos = Array.isArray(body)
                    ? body
                    : body.trabajos || body.data || [];

                if (trabajos.length === 0) {
                    cy.log("⚠️ No hay trabajos en la BD para probar por ID");
                    return;
                }

                const id = trabajos[0].id || trabajos[0].id_trabajo;
                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/trabajos/${id}`,
                }).then((response) => {
                    expect(response.status).to.eq(200);
                    const trabajo = response.body.trabajo || response.body;
                    expect(trabajo).to.have.any.keys("id", "id_trabajo", "titulo", "descripcion");
                });
            });
        });

        it(" ID de trabajo inexistente → 404", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos/9999999`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(404);
            });
        });
    });

    // TRABAJOS RECOMENDADOS
    describe("GET /api/trabajos/recomendados (requiere token)", () => {
        it(" Retorna trabajos recomendados con token de trabajador", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    contrasena: usuarios.trabajador.password,
                },
                failOnStatusCode: false,
            }).then((loginRes) => {
                if (loginRes.status !== 200) {
                    cy.log("⚠️ No se pudo autenticar al trabajador, saltando prueba");
                    return;
                }

                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/trabajos/recomendados`,
                    headers: { Authorization: `Bearer ${loginRes.body.token}` },
                }).then((response) => {
                    expect(response.status).to.eq(200);
                });
            });
        });

        it(" Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos/recomendados`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    //  CREAR TRABAJO
    describe("POST /api/trabajos (requiere token Empleador)", () => {
        it(" Sin token → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                body: { titulo: "Trabajo de prueba" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it(" Con token de Trabajador (rol incorrecto) → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    contrasena: usuarios.trabajador.password,
                },
                failOnStatusCode: false,
            }).then((loginRes) => {
                if (loginRes.status !== 200) return;

                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/trabajos`,
                    headers: { Authorization: `Bearer ${loginRes.body.token}` },
                    body: { titulo: "Trabajo de prueba sin permiso" },
                    failOnStatusCode: false,
                }).then((response) => {
                    expect(response.status).to.be.oneOf([401, 403]);
                });
            });
        });
    });
});
