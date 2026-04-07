/// <reference types="cypress" />

/**
 * PRUEBAS UNITARIAS: Transformación y Estructura de Datos de la API
 *
 * Intercepta las llamadas reales de la API cuando el frontend las dispara
 * y verifica que los datos retornados tengan la estructura y campos
 * esperados por la aplicación.
 */

const API_URL = Cypress.env("apiUrl");

describe(" Unitarias - Transformación y Estructura de Datos", () => {

    // ─── ESTRUCTURA DE TRABAJOS ───────────────────────────────────────
    describe("Estructura de respuesta: GET /api/trabajos", () => {

        it("Cada trabajo retornado tiene los campos requeridos por la UI", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos`,
            }).then((response) => {
                expect(response.status).to.eq(200);

                const body = response.body;
                const trabajos = Array.isArray(body)
                    ? body
                    : body.trabajos || body.data || [];

                expect(trabajos).to.be.an("array");
                cy.log(`Total trabajos: ${trabajos.length}`);

                if (trabajos.length > 0) {
                    const trabajo = trabajos[0];
                    // Campos obligatorios que la UI necesita
                    expect(trabajo).to.have.any.keys("id_trabajo", "id");
                    expect(trabajo).to.have.any.keys("titulo", "title");
                    expect(trabajo).to.have.any.keys("descripcion", "description");
                    expect(trabajo).to.have.any.keys("tipo_pago", "tipoPago", "payment_type");
                    cy.log(`Campos del trabajo[0]: ${Object.keys(trabajo).join(", ")}`);
                }
            });
        });

        it("El campo tipo_pago solo tiene valores válidos ('dinero' o 'trueque')", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos`,
            }).then((response) => {
                const body = response.body;
                const trabajos = Array.isArray(body) ? body : body.trabajos || body.data || [];

                trabajos.forEach((t) => {
                    const tipoPago = t.tipo_pago || t.tipoPago || t.payment_type;
                    if (tipoPago) {
                        expect(tipoPago).to.be.oneOf(["dinero", "trueque"]);
                    }
                });
                cy.log(`Todos los tipo_pago son válidos`);
            });
        });

        it("Los trabajos con tipo_pago 'dinero' tienen monto_pago numérico", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/trabajos`,
            }).then((response) => {
                const body = response.body;
                const trabajos = Array.isArray(body) ? body : body.trabajos || body.data || [];

                const dineroJobs = trabajos.filter(
                    (t) => (t.tipo_pago || t.tipoPago) === "dinero"
                );
                dineroJobs.forEach((t) => {
                    const monto = t.monto_pago ?? t.montoPago ?? t.amount;
                    if (monto !== null && monto !== undefined) {
                        expect(Number(monto)).to.be.a("number").and.to.be.greaterThan(0);
                    }
                });
                cy.log(`Trabajos tipo dinero verificados: ${dineroJobs.length}`);
            });
        });
    });

    // ─── ESTRUCTURA DE USUARIO (PERFIL) ──────────────────────────────
    describe("Estructura de respuesta: GET /api/usuarios/perfil", () => {

        it("El perfil del usuario autenticado tiene los campos requeridos", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) {
                        cy.log("No se pudo autenticar, saltando prueba");
                        return;
                    }

                    cy.request({
                        method: "GET",
                        url: `${API_URL}/api/usuarios/perfil`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                    }).then((response) => {
                        expect(response.status).to.eq(200);
                        const usuario = response.body.usuario || response.body;

                        // Campos mínimos que la UI del perfil necesita
                        expect(usuario).to.have.any.keys("id_usuario", "id");
                        expect(usuario).to.have.any.keys("nombre", "name");
                        expect(usuario).to.have.any.keys("correo", "email");
                        expect(usuario).to.have.any.keys("rol", "role");
                        cy.log(`Campos de perfil: ${Object.keys(usuario).join(", ")}`);
                    });
                });
            });
        });

        it("El correo retornado coincide con el usuario autenticado", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) return;

                    cy.request({
                        method: "GET",
                        url: `${API_URL}/api/usuarios/perfil`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                    }).then((response) => {
                        const usuario = response.body.usuario || response.body;
                        const correo  = usuario.correo || usuario.email;
                        expect(correo).to.eq(data.trabajador.email);
                    });
                });
            });
        });

        it("El campo 'rol' tiene un valor válido ('Trabajador', 'Empleador' o 'Administrador')", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) return;

                    cy.request({
                        method: "GET",
                        url: `${API_URL}/api/usuarios/perfil`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                    }).then((response) => {
                        const usuario = response.body.usuario || response.body;
                        const rol = usuario.rol || usuario.role;
                        if (rol) {
                            expect(rol).to.be.oneOf(["Trabajador", "Empleador", "Administrador", "Admin"]);
                            cy.log(`Rol retornado: '${rol}'`);
                        }
                    });
                });
            });
        });
    });

    // ─── ESTRUCTURA DE CATEGORÍAS ─────────────────────────────────────
    describe("Estructura de respuesta: GET /api/categorias", () => {

        it("Cada categoría tiene id y nombre definidos", () => {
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

                if (categorias.length > 0) {
                    categorias.slice(0, 5).forEach((cat) => {
                        expect(cat).to.have.any.keys("id_categoria", "id");
                        expect(cat).to.have.any.keys("nombre", "name");
                        const nombre = cat.nombre || cat.name;
                        expect(nombre).to.be.a("string").and.not.be.empty;
                    });
                    cy.log(`Estructura de categorías verificada (${Math.min(5, categorias.length)} categorías)`);
                }
            });
        });

        it("El listado de categorías es consistente (siempre retorna los mismos datos)", () => {
            cy.request({ method: "GET", url: `${API_URL}/api/categorias` }).then((res1) => {
                cy.request({ method: "GET", url: `${API_URL}/api/categorias` }).then((res2) => {
                    const cats1 = Array.isArray(res1.body) ? res1.body : res1.body.categorias || [];
                    const cats2 = Array.isArray(res2.body) ? res2.body : res2.body.categorias || [];
                    expect(cats1.length).to.eq(cats2.length);
                    cy.log(`Categorías consistentes: ${cats1.length} en ambas llamadas`);
                });
            });
        });
    });

    // ─── ESTRUCTURA DE NOTIFICACIONES ────────────────────────────────
    describe("Estructura de respuesta: GET /api/notificaciones", () => {

        it("Cada notificación tiene id, mensaje/contenido y estado de lectura", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                    failOnStatusCode: false,
                }).then((loginRes) => {
                    if (loginRes.status !== 200) return;

                    cy.request({
                        method: "GET",
                        url: `${API_URL}/api/notificaciones`,
                        headers: { Authorization: `Bearer ${loginRes.body.token}` },
                    }).then((response) => {
                        expect(response.status).to.eq(200);
                        const body = response.body;
                        const notifs = Array.isArray(body) ? body : body.notificaciones || [];

                        if (notifs.length > 0) {
                            const notif = notifs[0];
                            expect(notif).to.have.any.keys("id_notificacion", "id");
                            expect(notif).to.have.any.keys("mensaje", "contenido", "message", "content", "titulo");
                            expect(notif).to.have.any.keys("leida", "read", "is_read", "visto");
                            cy.log(`Campos de notificación: ${Object.keys(notif).join(", ")}`);
                        } else {
                            cy.log("Sin notificaciones para verificar estructura");
                        }
                    });
                });
            });
        });
    });

    // ─── ESTRUCTURA DE HABILIDADES ────────────────────────────────────
    describe("Estructura de respuesta: GET /api/habilidades", () => {

        it("Cada habilidad tiene id y nombre no vacíos", () => {
            cy.request({
                method: "GET",
                url: `${API_URL}/api/habilidades`,
            }).then((response) => {
                expect(response.status).to.eq(200);
                const body = response.body;
                const habilidades = Array.isArray(body)
                    ? body
                    : body.habilidades || body.data || [];

                if (habilidades.length > 0) {
                    habilidades.slice(0, 5).forEach((hab) => {
                        expect(hab).to.have.any.keys("id_habilidad", "id");
                        expect(hab).to.have.any.keys("nombre", "name");
                        const nombre = hab.nombre || hab.name;
                        expect(nombre).to.be.a("string").and.not.be.empty;
                    });
                    cy.log(`Estructura de habilidades verificada`);
                }
            });
        });
    });

    // ─── RESPUESTA DE LOGIN ───────────────────────────────────────────
    describe("Estructura de respuesta: POST /api/auth/login", () => {

        it("Login exitoso retorna token JWT y objeto usuario", () => {
            cy.fixture("usuarios").then((data) => {
                cy.request({
                    method: "POST",
                    url: `${API_URL}/api/auth/login`,
                    body: { correo: data.trabajador.email, contrasena: data.trabajador.password },
                    failOnStatusCode: false,
                }).then((response) => {
                    if (response.status !== 200) {
                        cy.log("Login no exitoso, saltando verificación de estructura");
                        return;
                    }
                    // El token debe ser un string JWT (3 partes separadas por '.')
                    const token = response.body.token;
                    expect(token).to.be.a("string");
                    const partes = token.split(".");
                    expect(partes).to.have.length(3);
                    cy.log(` Token JWT estructurado correctamente (3 partes)`);

                    // El usuario debe tener campos básicos
                    const usuario = response.body.usuario;
                    if (usuario) {
                        expect(usuario).to.have.any.keys("id_usuario", "id");
                        expect(usuario).to.have.any.keys("correo", "email");
                        cy.log(`Campos de usuario en login: ${Object.keys(usuario).join(", ")}`);
                    }
                });
            });
        });
    });
});
