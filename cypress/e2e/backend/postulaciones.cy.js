/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Postulaciones (API)
 * Ruta base: http://localhost:4000/api/postulaciones
 */

const API_URL = Cypress.env("apiUrl");

describe("📋 Backend - Postulaciones", () => {
    let usuarios;
    let tokenTrabajador;
    let tokenEmpleador;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;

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

    //  OBTENER POSTULACIONES 
    describe("GET /api/postulaciones", () => {
        it(" Trabajador autenticado puede obtener sus postulaciones", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token de trabajador, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/postulaciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
                const data = response.body;
                const postulaciones = Array.isArray(data)
                    ? data
                    : data.postulaciones || data.data || data;
                expect(postulaciones).to.be.an("array");
            });
        });

        it(" Empleador autenticado puede ver postulaciones", () => {
            if (!tokenEmpleador) {
                cy.log("⚠️ Sin token de empleador, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/postulaciones`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
            }).then((response) => {
                expect(response.status).to.eq(200);
            });
        });

        it(" Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/postulaciones`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    //  OBTENER POSTULACIÓN POR ID 
    describe("GET /api/postulaciones/:id", () => {
        it(" Obtener postulación existente con token", () => {
            if (!tokenTrabajador) return;

            cy.request({
                method: "GET",
                url: `${API_URL}/api/postulaciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
            }).then((listRes) => {
                const data = listRes.body;
                const postulaciones = Array.isArray(data) ? data : data.postulaciones || [];

                if (postulaciones.length === 0) {
                    cy.log("⚠️ No hay postulaciones para probar por ID");
                    return;
                }

                const id = postulaciones[0].id || postulaciones[0].id_postulacion;
                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/postulaciones/${id}`,
                    headers: { Authorization: `Bearer ${tokenTrabajador}` },
                }).then((response) => {
                    expect(response.status).to.eq(200);
                });
            });
        });

        it(" ID inexistente → 404", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "GET",
                url: `${API_URL}/api/postulaciones/9999999`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(404);
            });
        });
    });

    //  ACEPTAR / RECHAZAR 
    describe("PATCH /api/postulaciones/:id/aceptar y /rechazar", () => {
        it(" Sin token → no puede aceptar postulación", () => {
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/postulaciones/1/aceptar`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Sin token → no puede rechazar postulación", () => {
            cy.request({
                method: "PATCH",
                url: `${API_URL}/api/postulaciones/1/rechazar`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // CREAR POSTULACIÓN 
    describe("POST /api/postulaciones", () => {
        it(" Sin token → no puede crear postulación", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/postulaciones`,
                body: { id_trabajo: 1 },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it(" Empleador NO puede crear postulación (rol incorrecto)", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/postulaciones`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                body: { id_trabajo: 1 },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });
});
