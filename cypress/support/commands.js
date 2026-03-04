// ***********************************************
// Comandos personalizados de Cypress para GxNova
// ***********************************************

const API_URL = Cypress.env("apiUrl") || "http://localhost:4000";

/**
 * Comando: cy.loginAPI(email, password)
 * Realiza login directamente contra la API y guarda el token en localStorage
 * Usa este comando antes de pruebas que requieran autenticación sin pasar por la UI
 */
Cypress.Commands.add("loginAPI", (email, password) => {
    cy.request({
        method: "POST",
        url: `${API_URL}/api/auth/login`,
        body: { correo: email, contrasena: password },
        failOnStatusCode: false,
    }).then((response) => {
        if (response.status === 200 && response.body.token) {
            window.localStorage.setItem("token", response.body.token);
            // Guardar también algunos datos del usuario si vienen en la respuesta
            if (response.body.usuario) {
                window.localStorage.setItem(
                    "usuario",
                    JSON.stringify(response.body.usuario)
                );
            }
        }
        return response;
    });
});

/**
 * Comando: cy.loginUI(email, password)
 * Realiza login a través de la interfaz del frontend (formulario de /auth)
 */
Cypress.Commands.add("loginUI", (email, password) => {
    cy.visit("/auth");
    // Esperar a que el formulario esté visible
    cy.get("input[type='email'], input[name='correo'], input[placeholder*='correo'], input[placeholder*='email']", { timeout: 8000 })
        .first()
        .clear()
        .type(email);
    cy.get("input[type='password'], input[name='contrasena'], input[placeholder*='contraseña'], input[placeholder*='password']", { timeout: 8000 })
        .first()
        .clear()
        .type(password);
    cy.get("button[type='submit']").click();
    // Esperar a que redirija fuera de /auth
    cy.url({ timeout: 10000 }).should("not.include", "/auth");
});

/**
 * Comando: cy.getToken(email, password)
 * Obtiene el token JWT de la API y lo retorna para usar en cy.request
 */
Cypress.Commands.add("getToken", (email, password) => {
    return cy
        .request({
            method: "POST",
            url: `${API_URL}/api/auth/login`,
            body: { correo: email, contrasena: password },
        })
        .its("body.token");
});