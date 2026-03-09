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
    setupNodeEvents(on, config) {
      // Aquí se pueden agregar listeners de eventos de Node
    },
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
    // Credenciales de prueba - ajusta según tu base de datos
    trabajador_email: "trabajador@gxnova.com",
    trabajador_password: "123456",
    empleador_email: "empleador@gxnova.com",
    empleador_password: "123456",
    admin_email: "admin@gxnova.com",
    admin_password: "123456",
  },
});
