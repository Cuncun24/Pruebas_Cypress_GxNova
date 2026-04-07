/// <reference types="cypress" />

/**
 * PRUEBAS NO FUNCIONALES: Seguridad
 *
 * Verifica que las rutas protegidas de la API no son accesibles
 * sin autenticación, y que los datos de entrada se validan correctamente
 * para prevenir inyecciones y accesos no autorizados.
 */

const API_URL = Cypress.env("apiUrl");

describe(" No Funcionales - Seguridad", () => {

    // ─── RUTAS PROTEGIDAS SIN TOKEN ───────────────────────────────────
    describe("Rutas protegidas sin token → deben retornar 401 o 403", () => {

        const rutasProtegidas = [
            { method: "GET",    path: "/api/usuarios/perfil" },
            { method: "GET",    path: "/api/postulaciones" },
            { method: "GET",    path: "/api/notificaciones" },
            { method: "GET",    path: "/api/acuerdos" },
            { method: "GET",    path: "/api/historial" },
            { method: "GET",    path: "/api/transacciones" },
            { method: "POST",   path: "/api/trabajos" },
            { method: "POST",   path: "/api/postulaciones" },
            { method: "POST",   path: "/api/calificaciones" },
            { method: "DELETE", path: "/api/usuarios/9999999" },
        ];

        rutasProtegidas.forEach(({ method, path }) => {
            it(`${method} ${path} sin token → 401 o 403`, () => {
                cy.request({
                    method,
                    url: `${API_URL}${path}`,
                    body: {},
                    failOnStatusCode: false,
                }).then((response) => {
                    cy.log(`${method} ${path} → ${response.status}`);
                    expect(response.status).to.be.oneOf([401, 403]);
                });
            });
        });
    });

    // ─── TOKEN INVÁLIDO ───────────────────────────────────────────────
    describe("Token JWT inválido/expirado → debe ser rechazado", () => {

        const tokensFalsos = [
            "Bearer token_totalmente_falso_xyz",
            "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6OTk5OX0.fakeSignature",
            "notavalidtoken",
            "",
        ];

        tokensFalsos.forEach((token) => {
            it(`Token '${token.substring(0, 30)}...' → 401 o 403`, () => {
                cy.request({
                    method: "GET",
                    url: `${API_URL}/api/usuarios/perfil`,
                    headers: token ? { Authorization: token } : {},
                    failOnStatusCode: false,
                }).then((response) => {
                    cy.log(`Token test → ${response.status}`);
                    expect(response.status).to.be.oneOf([401, 403]);
                });
            });
        });
    });

    // ─── INYECCIÓN EN CAMPOS ──────────────────────────────────────────
    describe("Validación de entrada - Inyección y datos maliciosos", () => {

        it("XSS en campo correo de login → no retorna 200 (no autentica)", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: "<script>alert('xss')</script>@test.com",
                    contrasena: "password123",
                },
                failOnStatusCode: false,
            }).then((response) => {
                cy.log(`XSS login → ${response.status}`);
                expect(response.status).to.not.eq(200);
            });
        });

        it("SQL Injection en campo correo de login → no retorna 200", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: "' OR '1'='1",
                    contrasena: "' OR '1'='1",
                },
                failOnStatusCode: false,
            }).then((response) => {
                cy.log(`SQL Injection login → ${response.status}`);
                expect(response.status).to.not.eq(200);
            });
        });

        it("Título de trabajo con XSS → no se ejecuta el script en la respuesta", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.empleador.email, contrasena: data.empleador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) return;

                    cy.request({
                        method: "POST",
                        url: `${API_URL}/api/trabajos`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                        form: true,
                        body: {
                            titulo: "<script>alert('xss')</script>",
                            descripcion: "Descripción de prueba de seguridad",
                            tipo_pago: "dinero",
                            monto_pago: 100000,
                            ubicacion: "Bogotá",
                            id_categoria: 1,
                        },
                        failOnStatusCode: false,
                    }).then((response) => {
                        cy.log(`XSS en título de trabajo → ${response.status}`);
                        if (response.status === 201) {
                            // Si se creó, el backend debe haber saneado el título
                            const titulo = response.body?.trabajo?.titulo || "";
                            expect(titulo).to.not.include("<script>");
                            cy.log(`Título saneado: '${titulo}'`);

                            // Limpiar
                            if (response.body?.trabajo?.id_trabajo) {
                                cy.request({
                                    method: "DELETE",
                                    url: `${API_URL}/api/trabajos/${response.body.trabajo.id_trabajo}`,
                                    headers: { Authorization: `Bearer ${loginRes.body.token}` },
                                    failOnStatusCode: false,
                                });
                            }
                        }
                        // 400 si el backend rechaza el título con XSS = ✅
                        expect(response.status).to.be.oneOf([201, 400, 422]);
                    });
                });
            });
        });

        it("Longitud excesiva en campo de búsqueda/título → no genera error 500", () => {
            const tituloLargo = "A".repeat(5000);
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos`,
                qs: { busqueda: tituloLargo },
                failOnStatusCode: false,
            }).then((response) => {
                cy.log(`Título largo → ${response.status}`);
                expect(response.status).to.not.eq(500);
            });
        });
    });

    // ─── ACCESO ENTRE NIVELES DE ROL ─────────────────────────────────
    describe("Escalada de privilegios - Un rol no puede acceder a funciones de otro", () => {

        it("Trabajador no puede publicar trabajos (rol Empleador)", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) return;

                    cy.request({
                        method: "POST",
                        url: `${API_URL}/api/trabajos`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                        form: true,
                        body: {
                            titulo: "Intento sin permiso",
                            descripcion: "Prueba de escalada de privilegios",
                            tipo_pago: "dinero",
                            monto_pago: 100,
                            ubicacion: "Bogotá",
                            id_categoria: 1,
                        },
                        failOnStatusCode: false,
                    }).then((response) => {
                        expect(response.status).to.be.oneOf([401, 403]);
                        cy.log(`Trabajador intentando publicar → ${response.status} ✅`);
                    });
                });
            });
        });

        it("Empleador no puede obtener lista completa de usuarios (rol Admin)", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.empleador.email, contrasena: data.empleador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) return;

                    cy.request({
                        method: "GET",
                        url: `${API_URL}/api/usuarios/usuarios`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                        failOnStatusCode: false,
                    }).then((response) => {
                        expect(response.status).to.be.oneOf([401, 403]);
                        cy.log(`Empleador intentando acceder a lista de usuarios → ${response.status} ✅`);
                    });
                });
            });
        });
    });
});
