const API_URL = Cypress.env("apiUrl") || "http://localhost:4000";

/**
 * Comando: cy.loginAPI(email, password)
 *
 * FIX 1: Usa cy.session() para persistir el token correctamente entre visits.
 *         Sin esto hay race condition: el token se guarda después del visit.
 * FIX 2: Mensaje de error simplificado — el JSON largo del body causaba
 *         que Cypress reportara "expected 200 to equal 200" como fallo.
 */
Cypress.Commands.add("loginAPI", (email, password) => {
  cy.session(
    [email, password],
    () => {
      cy.request({
        method: "POST",
        url: `${API_URL}/api/auth/login`,
        headers: { "Content-Type": "application/json" },
        body: { correo: email, password: password },
        failOnStatusCode: false,
      }).then((response) => {

        cy.log("STATUS:", response.status);
        cy.log("RESPONSE:", JSON.stringify(response.body));
        expect(response.status).to.eq(
          200,
          `Login falló (${response.status}): ${response.body?.message ?? ""}`
        );
        expect(response.body.token, "El backend no devolvió token").to.exist;

        // Necesitamos una página cargada antes de acceder a window.localStorage
        cy.visit("/", { failOnStatusCode: false });

        cy.window().then((win) => {
          win.localStorage.setItem("token", response.body.token);
          if (response.body.usuario) {
            win.localStorage.setItem(
              "usuario",
              JSON.stringify(response.body.usuario)
            );
          }
        });
      });
    },
    {
      validate() {
        cy.window().its("localStorage").invoke("getItem", "token").should("exist");
      },
    }
  );
});

/**
 * Comando: cy.loginUI(email, password)
 * Realiza login a través del formulario de /auth
 */
Cypress.Commands.add("loginUI", (email, password) => {
  cy.visit("/auth");
  cy.get(
    "input[type='email'], input[name='correo'], input[placeholder*='correo'], input[placeholder*='email']",
    { timeout: 8000 }
  )
    .first()
    .clear()
    .type(email);
  cy.get(
    "input[type='password'], input[name='contrasena'], input[placeholder*='contraseña'], input[placeholder*='password']",
    { timeout: 8000 }
  )
    .first()
    .clear()
    .type(password);
  cy.get("button[type='submit']").click();
  cy.url({ timeout: 10000 }).should("not.include", "/auth");
});

/**
 * Comando: cy.getToken(email, password)
 * Retorna el token JWT para usar en cy.request encadenados
 */
Cypress.Commands.add("getToken", (email, password) => {
  return cy
    .request({
      method: "POST",
      url: `${API_URL}/api/auth/login`,
      body: { correo: email, password: password },
    })
    .its("body.token");
});