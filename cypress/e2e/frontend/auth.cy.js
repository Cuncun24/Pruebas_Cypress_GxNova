/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Autenticación (Login/Registro)
 * Ruta: http://localhost:5173/auth
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 * y el BACKEND en http://localhost:4000
 */

describe("🔑 Frontend - Autenticación (/auth)", () => {
    let usuarios;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;
        });
    });

    // CARGA DEL FORMULARIO 
    describe("Carga de la página /auth", () => {
        it("La página /auth carga correctamente", () => {
            cy.visit("/auth");
            cy.url().should("include", "/auth");
            cy.get("body").should("be.visible");
        });

        it("Existe un campo de correo electrónico", () => {
            cy.visit("/auth");
            cy.get(
                "input[type='email'], input[name='correo'], input[name='email'], input[placeholder*='correo'], input[placeholder*='Email']",
                { timeout: 8000 }
            ).should("be.visible");
        });

        it("Existe un campo de contraseña", () => {
            cy.visit("/auth");
            cy.get(
                "input[type='password'], input[name='contrasena'], input[name='password'], input[placeholder*='contraseña'], input[placeholder*='password']",
                { timeout: 8000 }
            ).should("be.visible");
        });

        it("Existe un botón de submit/login visible", () => {
            cy.visit("/auth");
            cy.get("button[type='submit'], button", { timeout: 8000 })
                .filter(
                    ":contains('Iniciar'), :contains('Login'), :contains('Entrar'), :contains('Ingresar')"
                )
                .should("be.visible");
        });
    });

    // VALIDACIÓN DE CAMPOS VACÍOS 
    describe("Validación del formulario", () => {
        beforeEach(() => {
            cy.visit("/auth");
        });

        it(" No permite enviar el formulario con campos vacíos (HTML5 validation)", () => {
            cy.get("button[type='submit']").click({ force: true });
            // La URL no debe cambiar (no se envió)
            cy.url().should("include", "/auth");
        });

        it("Muestra error con correo inválido", () => {
            cy.get(
                "input[type='email'], input[name='correo'], input[placeholder*='correo']"
            )
                .first()
                .type("no-es-un-email");
            cy.get("button[type='submit']").click({ force: true });
            cy.url().should("include", "/auth");
        });
    });

    // LOGIN FALLIDO 
    describe("Login con credenciales incorrectas", () => {
        beforeEach(() => {
            cy.visit("/auth");
        });

        it(" Muestra mensaje de error con credenciales incorrectas", () => {
            cy.get(
                "input[type='email'], input[name='correo'], input[placeholder*='correo'], input[placeholder*='Email']"
            )
                .first()
                .type("noexiste@correo.com");

            cy.get(
                "input[type='password'], input[name='contrasena'], input[placeholder*='contraseña']"
            )
                .first()
                .type("contraseña_incorrecta");

            cy.get("button[type='submit']").click();

            // Esperar a que aparezca un mensaje de error
            cy.get(
                "[class*='error'], [class*='alert'], [class*='notification'], [role='alert'], p[style*='color']",
                { timeout: 8000 }
            ).should("exist");

            // NO debe redirigir fuera de /auth
            cy.url().should("include", "/auth");
        });
    });

    //  LOGIN EXITOSO 
    describe("Login con credenciales válidas", () => {
        it("Redirige al home u otra página tras login exitoso", () => {
            cy.visit("/auth");

            cy.get(
                "input[type='email'], input[name='correo'], input[placeholder*='correo'], input[placeholder*='Email']"
            )
                .first()
                .clear()
                .type(Cypress.env("trabajador_email"));

            cy.get(
                "input[type='password'], input[name='contrasena'], input[placeholder*='contraseña']"
            )
                .first()
                .clear()
                .type(Cypress.env("trabajador_password"));

            cy.get("button[type='submit']").click();

            // Tras login exitoso, ya no debe estar en /auth
            cy.url({ timeout: 10000 }).should("not.include", "/auth");
        });
    });

    //  CAMBIO ENTRE LOGIN Y REGISTRO 
    describe("Cambio entre Login y Registro", () => {
        it(" Existe un botón o enlace para cambiar entre Login y Registro", () => {
            cy.visit("/auth");
            cy.get("button, a", { timeout: 8000 })
                .filter(
                    ":contains('Registrar'), :contains('Crear cuenta'), :contains('Registro'), :contains('Sign up')"
                )
                .should("exist");
        });
    });
});
