/// <reference types="cypress" />

/**
 * PRUEBA BACKEND API: Publicar un Trabajo
 * POST http://localhost:4000/api/trabajos
 *
 * Campos obligatorios (del controlador):
 *   - titulo, descripcion, tipo_pago, ubicacion, id_categoria
 *   - monto_pago    (si tipo_pago === "dinero")
 *   - descripcion_trueque (si tipo_pago === "trueque")
 *
 * Rol requerido: Empleador o Administrador
 */

const API_URL = Cypress.env("apiUrl");

describe("Backend API - Publicar un Trabajo", () => {
    let tokenEmpleador;
    let tokenTrabajador;
    let primeraCategoriaId;
    let trabajoCreadoId; // Para limpieza al final

    // ─── SETUP INICIAL ────────────────────────────────────────────────
    before(() => {
        cy.fixture("usuarios").then((usuarios) => {
            // Obtener token del empleador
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
                    tokenEmpleador = res.body.token;
                }
            });

            // Obtener token del trabajador (para probar permisos)
            cy.request({
                method: "POST",
                url: `${API_URL}/api/auth/login`,
                body: {
                    correo: usuarios.trabajador.email,
                    contrasena: usuarios.trabajador.password,
                },
                failOnStatusCode: false,
            }).then((res) => {
                if (res.status === 200) {
                    tokenTrabajador = res.body.token;
                }
            });

            // Obtener la primera categoría disponible
            cy.request({
                method: "GET",
                url: `${API_URL}/api/categorias`,
            }).then((res) => {
                if (res.status === 200) {
                    const cats = res.body.categorias || res.body;
                    if (Array.isArray(cats) && cats.length > 0) {
                        primeraCategoriaId = cats[0].id_categoria;
                    }
                }
            });
        });
    });

    // ─── PUBLICAR TRABAJO: CASOS EXITOSOS ─────────────────────────────
    describe(" Publicación exitosa", () => {
        it(" Empleador puede publicar un trabajo con pago en dinero", () => {
            if (!tokenEmpleador || !primeraCategoriaId) {
                cy.log("⚠️ Sin token de empleador o categoría, saltando prueba");
                return;
            }

            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: {
                    Authorization: `Bearer ${tokenEmpleador}`,
                },
                form: true, // Envío como form-data (multipart)
                body: {
                    titulo: "Prueba Cypress - Diseñador UI",
                    descripcion: "Necesito un diseñador para crear el logo de mi empresa. Buen presupuesto.",
                    tipo_pago: "dinero",
                    monto_pago: 500000,
                    ubicacion: "Bogotá, Colombia",
                    id_categoria: primeraCategoriaId,
                },
            }).then((response) => {
                expect(response.status).to.eq(201);
                expect(response.body).to.have.property("message", "Trabajo creado exitosamente.");
                expect(response.body).to.have.property("trabajo");
                expect(response.body.trabajo).to.have.property("id_trabajo");
                expect(response.body.trabajo).to.have.property("titulo", "Prueba Cypress - Diseñador UI");
                expect(response.body.trabajo).to.have.property("tipo_pago", "dinero");
                expect(response.body.trabajo).to.have.property("ubicacion", "Bogotá, Colombia");

                // Guardar ID para eliminarlo después (limpieza)
                trabajoCreadoId = response.body.trabajo.id_trabajo;
                cy.log(`Trabajo creado con ID: ${trabajoCreadoId}`);
            });
        });

        it(" Empleador puede publicar un trabajo con pago por trueque", () => {
            if (!tokenEmpleador || !primeraCategoriaId) return;

            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    titulo: "Prueba Cypress - Pintor de habitaciones",
                    descripcion: "Necesito pintar dos habitaciones. Pago con clases de inglés.",
                    tipo_pago: "trueque",
                    descripcion_trueque: "Ofrezco clases de inglés a cambio (10 horas)",
                    ubicacion: "Medellín, Colombia",
                    id_categoria: primeraCategoriaId,
                },
            }).then((response) => {
                expect(response.status).to.eq(201);
                expect(response.body.trabajo).to.have.property("tipo_pago", "trueque");
                expect(response.body.trabajo).to.have.property("descripcion_trueque");
                cy.log(` Trabajo trueque creado con ID: ${response.body.trabajo.id_trabajo}`);

                // Limpiar: eliminar el trabajo recién creado
                cy.request({
                    method: "DELETE",
                    url: `${API_URL}/api/trabajos/${response.body.trabajo.id_trabajo}`,
                    headers: { Authorization: `Bearer ${tokenEmpleador}` },
                    failOnStatusCode: false,
                });
            });
        });

        it(" El trabajo publicado aparece en la lista pública", () => {
            if (!trabajoCreadoId) {
                cy.log("⚠️ No hay ID de trabajo creado, saltando prueba");
                return;
            }

            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos/${trabajoCreadoId}`,
            }).then((response) => {
                expect(response.status).to.eq(200);
                expect(response.body).to.have.property("trabajo");
                expect(response.body.trabajo.id_trabajo).to.eq(trabajoCreadoId);
            });
        });
    });

    // ─── VALIDACIONES DE CAMPOS OBLIGATORIOS ──────────────────────────
    describe(" Validación de campos obligatorios", () => {
        it(" Sin título → 400", () => {
            if (!tokenEmpleador || !primeraCategoriaId) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    // titulo: omitido
                    descripcion: "Descripción de prueba",
                    tipo_pago: "dinero",
                    monto_pago: 100000,
                    ubicacion: "Bogotá",
                    id_categoria: primeraCategoriaId,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(400);
                expect(response.body).to.have.property("error");
                cy.log(`Mensaje de error: ${response.body.error}`);
            });
        });

        it(" Sin descripción → 400", () => {
            if (!tokenEmpleador || !primeraCategoriaId) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    titulo: "Título de prueba",
                    // descripcion: omitida
                    tipo_pago: "dinero",
                    monto_pago: 100000,
                    ubicacion: "Bogotá",
                    id_categoria: primeraCategoriaId,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(400);
            });
        });

        it("Sin ubicación → 400", () => {
            if (!tokenEmpleador || !primeraCategoriaId) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    titulo: "Título",
                    descripcion: "Descripción",
                    tipo_pago: "dinero",
                    monto_pago: 100000,
                    // ubicacion: omitida
                    id_categoria: primeraCategoriaId,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(400);
            });
        });

        it(" Tipo pago 'dinero' sin monto_pago → 400", () => {
            if (!tokenEmpleador || !primeraCategoriaId) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    titulo: "Título",
                    descripcion: "Descripción",
                    tipo_pago: "dinero",
                    // monto_pago: omitido
                    ubicacion: "Bogotá",
                    id_categoria: primeraCategoriaId,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(400);
                expect(response.body.error).to.include("monto_pago");
            });
        });

        it(" Tipo pago 'trueque' sin descripcion_trueque → 400", () => {
            if (!tokenEmpleador || !primeraCategoriaId) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    titulo: "Título",
                    descripcion: "Descripción",
                    tipo_pago: "trueque",
                    // descripcion_trueque: omitida
                    ubicacion: "Bogotá",
                    id_categoria: primeraCategoriaId,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(400);
                expect(response.body.error).to.include("descripcion_trueque");
            });
        });

        it(" Sin categoría → 400", () => {
            if (!tokenEmpleador) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                form: true,
                body: {
                    titulo: "Título",
                    descripcion: "Descripción",
                    tipo_pago: "dinero",
                    monto_pago: 100000,
                    ubicacion: "Bogotá",
                    // id_categoria: omitida
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.eq(400);
            });
        });
    });

    // CONTROL DE ACCESO 
    describe("🔒 Control de acceso por rol", () => {
        it(" Sin token → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                form: true,
                body: { titulo: "Trabajo sin auth" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });

        it("Trabajador (sin rol Empleador) NO puede publicar → 401 o 403", () => {
            if (!tokenTrabajador || !primeraCategoriaId) return;
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: `Bearer ${tokenTrabajador}` },
                form: true,
                body: {
                    titulo: "Trabajo sin permiso",
                    descripcion: "Descripción",
                    tipo_pago: "dinero",
                    monto_pago: 100000,
                    ubicacion: "Bogotá",
                    id_categoria: primeraCategoriaId,
                },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
                cy.log(`Respuesta del servidor: ${JSON.stringify(response.body)}`);
            });
        });

        it(" Token inválido/expirado → 401 o 403", () => {
            cy.request({
                method: "POST",
                url: `${API_URL}/api/trabajos`,
                headers: { Authorization: "Bearer token_falso_xyz_123" },
                form: true,
                body: { titulo: "Trabajo con token inválido" },
                failOnStatusCode: false,
            }).then((response) => {
                expect(response.status).to.be.oneOf([401, 403]);
            });
        });
    });

    // LIMPIEZA 
    after(() => {
        if (trabajoCreadoId && tokenEmpleador) {
            cy.request({
                method: "DELETE",
                url: `${API_URL}/api/trabajos/${trabajoCreadoId}`,
                headers: { Authorization: `Bearer ${tokenEmpleador}` },
                failOnStatusCode: false,
            }).then((res) => {
                cy.log(`🧹 Trabajo de prueba (ID: ${trabajoCreadoId}) eliminado. Status: ${res.status}`);
            });
        }
    });
});
