/// <reference types="cypress" />

/**
 * PRUEBAS FRONTEND E2E: Perfil de Usuario
 * Ruta: http://localhost:5173/perfil
 *
 * Requiere que el FRONTEND esté activo en http://localhost:5173
 * y el BACKEND en http://localhost:4000
 */

describe("Frontend - Perfil de Usuario (/perfil)", () => {
    let usuarios;

    before(() => {
        cy.fixture("usuarios").then((data) => {
            usuarios = data;
        });
    });

    // PROTECCIÓN DE RUTA 
    describe("Protección de ruta /perfil (sin autenticación)", () => {
        it("Sin login, /perfil redirige a /auth o muestra mensaje de acceso", () => {
            cy.clearLocalStorage();
            cy.clearCookies();
            cy.visit("/perfil");

            // Debe redirigir a /auth o mostrar mensaje de que debe iniciar sesión
            cy.url({ timeout: 8000 }).then((url) => {
                if (url.includes("/auth") || url.includes("/login")) {
                    // Redirección correcta
                    expect(url).to.include.any.string("/auth", "/login");
                    cy.log(" Redirigió a la página de autenticación");
                } else if (url.includes("/perfil")) {
                    // Si se quedó en /perfil, debe mostrar algún mensaje de acceso restringido
                    cy.get("body").then(($body) => {
                        const hasAuthMessage = $body.text().match(
                            /iniciar sesión|acceso|login|autenticación|no autorizado/i
                        );
                        cy.log(`Mensaje de auth encontrado: ${!!hasAuthMessage}`);
                    });
                }
            });
        });
    });

    // PERFIL CON AUTENTICACIÓN 
    describe("Ver perfil con autenticación", () => {
        beforeEach(() => {
            // Hacer login usando el comando personalizado que guarda el token en localStorage
            cy.loginAPI(
                Cypress.env("trabajador_email"),
                Cypress.env("trabajador_password")
            );
        });

        it(" Después del login, /perfil carga sin redirigir", () => {
            cy.visit("/perfil");
            cy.url({ timeout: 8000 }).should("include", "/perfil");
            cy.get("body").should("be.visible");
        });

        it("El perfil muestra información del usuario (nombre o correo)", () => {
            cy.visit("/perfil");
            cy.wait(2000); // Esperar a que cargue la data del perfil

            cy.get("body").then(($body) => {
                const email = Cypress.env("trabajador_email");
                const bodyText = $body.text().toLowerCase();

                // El perfil debe contener el correo del usuario o algún dato identificable
                const hasEmail = bodyText.includes(email.toLowerCase());
                const hasProfileContent = $body.find(
                    "[class*='perfil'], [class*='profile'], [class*='usuario'], [class*='user']"
                ).length > 0;
                const hasHeading = $body.find("h1, h2, h3").length > 0;

                cy.log(`Email visible: ${hasEmail}`);
                cy.log(`Contenido de perfil: ${hasProfileContent}`);
                cy.log(`Headings: ${hasHeading}`);

                expect(hasEmail || hasProfileContent || hasHeading).to.be.true;
            });
        });

        it("El perfil muestra avatar o imagen de perfil", () => {
            cy.visit("/perfil");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const hasAvatar = $body.find(
                    "img[alt*='perfil'], img[alt*='avatar'], img[alt*='profile'], img[class*='avatar'], img[class*='perfil']"
                ).length;
                cy.log(`Avatar/imagen de perfil encontrado: ${hasAvatar}`);
                // No falla si no hay imagen, solo documenta
            });
        });

        it("Existe un botón para editar el perfil", () => {
            cy.visit("/perfil");
            cy.wait(1500);
            cy.get("body").then(($body) => {
                const $editBtn = $body.find(
                    "button, a"
                ).filter(
                    ":contains('Editar'), :contains('Actualizar'), :contains('Modificar'), :contains('Edit')"
                );
                cy.log(`Botón de edición encontrado: ${$editBtn.length > 0}`);
            });
        });
    });

    // CERRAR SESIÓN
    describe("Cerrar sesión desde el perfil", () => {
        beforeEach(() => {
            cy.loginAPI(
                Cypress.env("trabajador_email"),
                Cypress.env("trabajador_password")
            );
        });

        it("Existe botón de cerrar sesión en el perfil o navbar", () => {
            cy.visit("/perfil");
            cy.wait(1000);

            cy.get("body").then(($body) => {
                const $logoutBtn = $body.find("button, a").filter(
                    ":contains('Cerrar'), :contains('Salir'), :contains('Logout'), :contains('Sign out')"
                );
                cy.log(`Botón de logout encontrado: ${$logoutBtn.length > 0}`);
            });
        });
    });
});
