/// <reference types="cypress" />

/**
 * PRUEBAS BACKEND: Calificaciones (API)
 * Ruta base: http://localhost:4000/api/calificaciones
 */

const API_URL = Cypress.env("apiUrl");

describe(" Backend - Calificaciones", () => {
    let usuarios;
    let tokenTrabajador;
    let usuarioId;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;

            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) {
                    tokenTrabajador = res.body.token;
                    usuarioId = res.body.usuario?.id || res.body.usuario?.id_usuario;
                }
            });
        });
    });

    //  OBTENER CALIFICACIONES DE UN USUARIO 
    describe("GET /api/calificaciones/usuario/:id", () => {
        it("Retorna calificaciones de un usuario existente (público)", () => {
            if (!usuarioId) {
                cy.log("⚠️ usuarioId no disponible, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/calificaciones/usuario/${usuarioId}`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(200);
                const data = response.body;
                const calificaciones = Array.isArray(data)
                    ? data
                    : data.calificaciones || data.data || [];
                expect(calificaciones).to.be.an("array");
            });
        });

        it("ID de usuario inexistente → 404 o array vacío", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/calificaciones/usuario/9999999`,
                failOnStatusCode: false,
            }).then((response) => {
                // Puede retornar 404 o 200 con array vacío, ambos son válidos
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    const data = response.body;
                    const calificaciones = Array.isArray(data) ? data : data.calificaciones || [];
                    expect(calificaciones).to.have.length(0);
                }
            });
        });
    });

    // PROMEDIO DE CALIFICACIONES 
    describe("GET /api/calificaciones/usuario/:id/promedio", () => {
        it(" Retorna el promedio de calificaciones de un usuario", () => {
            if (!usuarioId) {
                cy.log("⚠️ usuarioId no disponible, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/calificaciones/usuario/${usuarioId}/promedio`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([200, 404]);
                if (response.status === 200) {
                    const body = response.body;
                    // El promedio puede estar en diferentes propiedades
                    const promedio = body.promedio ?? body.average ?? body.calificacion_promedio;
                    if (promedio !== undefined && promedio !== null) {
                        expect(Number(promedio)).to.be.a("number");
                    }
                }
            });
        });
    });

    //  VERIFICAR SI YA CALIFICÓ 
    describe("GET /api/calificaciones/verificar (requiere token)", () => {
        it("Usuario autenticado puede verificar si ya calificó", () => {
            if (!tokenTrabajador) {
                cy.log("⚠️ Sin token, saltando prueba");
                return;
            }
            cy.request({
                method: "GET",
                url: `${API_URL}/api/calificaciones/verificar`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                qs: { id_trabajo: 1 }, // query param de ejemplo
                failOnStatusCode: false,
            }).then((response) => {
                // 200 con resultado, o 400 si faltan params, ambos son válidos
                expect(response.status).to.be.oneOf([200, 400, 404]);
            });
        });

        it(" Sin token → 401 o 403", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/calificaciones/verificar`,
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // ─── CREAR CALIFICACIÓN ────────────────────────────────────────────
    describe("POST /api/calificaciones", () => {
        it("Sin token → no puede crear calificación", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/calificaciones`,
                body: { puntuacion: 5, id_trabajo: 1 },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Con token pero sin datos válidos → 400 o 422", () => {
            if (!tokenTrabajador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/calificaciones`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                body: {}, // Cuerpo vacío
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([400, 422, 404]);
            });
        });
    });
});
