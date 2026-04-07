const { defineConfig } = require("cypress");

module.exports = defineConfig({
  reporter: "mochawesome",
  reporterOptions: {
    reportDir: "cypress/reports",
    overwrite: false,
    html: true,
    json: true,
  },

  e2e: {
    baseUrl: "http://localhost:5173",
    setupNodeEvents(on, config) { },
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1280,
    viewportHeight: 720,
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 8000,
    requestTimeout: 10000,
  },

  env: {
    apiUrl: "http://localhost:4000",
    trabajador_email: "luis@worker.com",
    trabajador_password: "password123",
    empleador_email: "carlos@cliente.com",
    empleador_password: "password123",
    admin_email: "admin@gxnova.com",
    admin_password: "password123",
  },
});
