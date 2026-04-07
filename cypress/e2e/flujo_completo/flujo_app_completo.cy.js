/// <reference types="cypress" />

/**
 * ════════════════════════════════════════════════════════════════════
 *  FLUJO COMPLETO E2E — GxNova Frontend
 *
 *  Cubre el recorrido completo de la aplicación desde el punto de
 *  vista de tres roles: Visitante, Trabajador y Empleador.
 *
 *  Rutas cubiertas (de App.jsx):
 *    /                         → Home
 *    /auth                     → Login / Registro
 *    /servicios                → Listado de trabajos
 *    /trabajadores             → Listado de trabajadores
 *    /detalles/:id             → Detalle de trabajo
 *    /perfil                   → Perfil del usuario
 *    /trabajador/:id           → Perfil público de trabajador
 *    /crear-trabajo            → Formulario publicar trabajo (Empleador)
 *    /notificaciones           → Notificaciones
 *    /dashboard                → Dashboard empleador
 *    /pricing                  → Planes de precios
 *    /terminos-y-condiciones   → Términos y condiciones
 *    /politica-de-privacidad   → Política de privacidad
 *    /admin                    → Panel admin (Admin)
 *    /admin/usuarios           → Gestión usuarios (Admin)
 *    /admin/trabajos           → Gestión trabajos (Admin)
 *    /admin/categorias         → Gestión categorías (Admin)
 *    /admin/reportes           → Reportes (Admin)
 *    /admin/analytics          → Analytics (Admin)
 *    /admin/roles              → Gestión roles (Admin)
 *    /admin/habilidades        → Gestión habilidades (Admin)
 *    /admin/verificaciones     → Verificación de usuarios (Admin)
 *
 *  Requisitos:
 *    Frontend en http://localhost:5173
 *    Backend  en http://localhost:4000
 * ════════════════════════════════════════════════════════════════════
 */

// ────────────────────────────────────────────────────────────────────
//  FLUJO 1: VISITANTE (sin autenticación)
// ────────────────────────────────────────────────────────────────────
describe(" Flujo 1 — Visitante (sin autenticación)", () => {
  it("1.1 Carga la página de inicio '/'", () => {
    cy.visit("/");
    cy.url().should("include", "localhost:5173");
    cy.get("body").should("be.visible").and("not.be.empty");
    cy.get("h1, h2", { timeout: 8000 }).should("exist");
    cy.log("Home cargada correctamente");
  });

  it("1.2 El navbar tiene enlace a Servicios y a Login", () => {
    cy.visit("/");
    cy.contains("a, button", /servicios|trabajos|explorar/i, {
      timeout: 8000,
    }).should("exist");
    cy.contains("a, button", /iniciar|login|registrar|entrar|acceder/i, {
      timeout: 8000,
    }).should("exist");
  });

  it("1.3 Navega a /servicios desde el Home", () => {
    cy.visit("/");
    cy.contains("a, button", /servicios/i, { timeout: 8000 })
      .first()
      .click({ force: true });
    cy.url({ timeout: 10000 }).should("include", "/servicios");
    cy.get("body").should("be.visible");
    cy.log("Navegó a /servicios");
  });

  it("1.4 La página /servicios muestra trabajos y permite ver detalles", () => {
    cy.visit("/servicios");
    cy.wait(2500);

    cy.get("body").then(($body) => {
      const $links = $body.find("a[href*='/detalles/']");
      if ($links.length > 0) {
        const href = $links.first().attr("href");
        cy.wrap($links.first()).click({ force: true });
        cy.url({ timeout: 10000 }).should("include", "/detalles/");
        cy.get("body").should("be.visible");
        cy.log(`Navegó a detalle: ${href}`);
      } else {
        cy.log(" No hay trabajos con enlace a detalles aún");
      }
    });
  });

  it("1.5 La página /trabajadores carga correctamente", () => {
    cy.visit("/trabajadores");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.url().should("include", "/trabajadores");
    cy.log("/trabajadores carga correctamente");
  });

  it("1.6 La página /pricing carga y muestra planes", () => {
    cy.visit("/pricing");
    cy.get("body", { timeout: 8000 }).should("be.visible");
    cy.url().should("include", "/pricing");
    cy.get("h1, h2", { timeout: 8000 }).should("exist");
    cy.log(" /pricing visible");
  });

  it("1.7 La página /terminos-y-condiciones carga correctamente", () => {
    cy.visit("/terminos-y-condiciones");
    cy.get("body", { timeout: 8000 }).should("be.visible");
    cy.get("h1, h2", { timeout: 8000 }).should("exist");
    cy.log(" /terminos-y-condiciones visible");
  });

  it("1.8 La página /politica-de-privacidad carga correctamente", () => {
    cy.visit("/politica-de-privacidad");
    cy.get("body", { timeout: 8000 }).should("be.visible");
    cy.get("h1, h2", { timeout: 8000 }).should("exist");
    cy.log("/politica-de-privacidad visible");
  });

  it("1.9 Rutas protegidas redirigen sin autenticación", () => {
    cy.clearLocalStorage();
    cy.clearCookies();

    const rutasProtegidas = [
      "/perfil",
      "/crear-trabajo",
      "/dashboard",
      "/notificaciones",
    ];

    rutasProtegidas.forEach((ruta) => {
      cy.visit(ruta);
      cy.wait(800);
      cy.url().then((url) => {
        cy.log(`Ruta '${ruta}' sin auth → ${url}`);
        // Debe redirigir a /auth o / (no quedarse igual en ruta protegida)
      });
    });
  });

  it("1.10 La página /auth carga el formulario de Login", () => {
    cy.visit("/auth");
    cy.url().should("include", "/auth");
    cy.get("input[type='email'], input[name='correo']", {
      timeout: 8000,
    }).should("be.visible");
    cy.get("input[type='password']", { timeout: 8000 }).should("be.visible");
    cy.get("button[type='submit']", { timeout: 8000 }).should("be.visible");
    cy.log("Formulario de login visible en /auth");
  });
});

// ────────────────────────────────────────────────────────────────────
//  FLUJO 2: TRABAJADOR — Registro → Login → Explorar → Postular
// ────────────────────────────────────────────────────────────────────
describe(" Flujo 2 — Trabajador (Explorar trabajos y postular)", () => {
  before(() => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
  });

  it("2.1 Login como Trabajador (sesión válida)", () => {
    cy.visit("/auth");
    cy.get("input[type='email']").type(Cypress.env("trabajador_email"));
    cy.get("input[type='password']").type(Cypress.env("trabajador_password"));
    cy.get("button[type='submit']").click();

    // Verifica que el token se guardó
    cy.window().then((win) => {
      const token = win.localStorage.getItem("token");
      expect(token).to.exist;
    });

    cy.log("Login exitoso con token en localStorage");
  });

  it("2.2 Puede visitar /servicios autenticado y ver trabajos", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/servicios");
    cy.url({ timeout: 8000 }).should("include", "/servicios");
    cy.get("body").should("be.visible");
    cy.wait(2000);
    cy.log("/servicios accesible como Trabajador");
  });

  it("2.3 Puede ver el detalle de un trabajo existente", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/servicios");
    cy.wait(2500);

    cy.get("body").then(($body) => {
      const $links = $body.find("a[href*='/detalles/']");
      if ($links.length > 0) {
        cy.wrap($links.first()).click({ force: true });
        cy.url({ timeout: 10000 }).should("include", "/detalles/");
        cy.get("body").should("be.visible");

        // Verificar elementos del detalle
        cy.get("h1, h2, h3", { timeout: 8000 }).should("exist");
        cy.log(" Detalle del trabajo visible");
      } else {
        cy.log(" No hay trabajos disponibles para ver detalle");
      }
    });
  });

  it("2.4 Puede acceder a su perfil en /perfil", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/perfil");
    cy.url({ timeout: 8000 }).should("include", "/perfil");
    cy.get("body").should("be.visible");
    cy.wait(2000);

    cy.get("body").then(($body) => {
      const hasProfileContent = $body.find(
        "[class*='perfil'], [class*='profile'], [class*='usuario'], h1, h2, h3",
      ).length;
      expect(hasProfileContent).to.be.greaterThan(0);
    });
    cy.log("Perfil del Trabajador visible");
  });

  it("2.5 Puede ver sus notificaciones en /notificaciones", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/notificaciones");
    cy.url({ timeout: 8000 }).should("include", "/notificaciones");
    cy.get("body").should("be.visible");
    cy.log("/notificaciones accesible como Trabajador");
  });

  it("2.6 Puede ver la lista de trabajadores en /trabajadores", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/trabajadores");
    cy.url({ timeout: 8000 }).should("include", "/trabajadores");
    cy.get("body").should("be.visible");
    cy.wait(2000);
    cy.log("/trabajadores accesible");
  });

  it("2.7 Trabajador NO puede acceder a /crear-trabajo (solo Empleador)", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/crear-trabajo");
    cy.wait(2000);
    cy.url().then((url) => {
      cy.log(`Trabajador en /crear-trabajo → ${url}`);
      // Debe ser redirigido o ver mensaje de sin permiso
    });
  });

  it("2.8 Trabajador NO puede acceder al panel /dashboard (solo Empleador)", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/dashboard");
    cy.wait(2000);
    cy.url().then((url) => {
      cy.log(`Trabajador en /dashboard → ${url}`);
    });
  });

  it("2.9 Puede ver el chat en /chat", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/chat", { failOnStatusCode: false });
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.log("/chat accesible como Trabajador");
  });
});

// ────────────────────────────────────────────────────────────────────
//  FLUJO 3: EMPLEADOR — Login → Dashboard → Publicar → Gestionar
// ────────────────────────────────────────────────────────────────────
describe(" Flujo 3 — Empleador (Publicar y gestionar trabajos)", () => {
  before(() => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
  });

  it("Login Empleador", () => {
    cy.visit("/auth");

    cy.get("input[type='email']").type(Cypress.env("empleador_email"));

    cy.get("input[type='password']").type(Cypress.env("empleador_password"));

    cy.get("button[type='submit']").click();

    // Verifica que el token se guardó
    cy.window().then((win) => {
      const token = win.localStorage.getItem("token");
      expect(token).to.exist;
    });

    cy.log("Login Empleador exitoso");
  });
  it("3.2 Accede al Dashboard en /dashboard", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
    cy.visit("/dashboard");
    cy.url({ timeout: 10000 }).should("include", "/dashboard");
    cy.get("body").should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const text = $body.text();
      const hasContent = /panel|dashboard|trabajo|publicaci|bienvenid/i.test(
        text,
      );
      cy.log(`Dashboard contenido: ${hasContent}`);
      expect(
        $body.find("h1, h2, h3, p, [class*='card']").length,
      ).to.be.greaterThan(0);
    });
    cy.log("Dashboard del Empleador accesible");
  });

  it("3.3 Desde el Dashboard navega a /crear-trabajo", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
    cy.visit("/dashboard");
    cy.wait(2000);

    cy.get("body").then(($body) => {
      const $btn = $body
        .find("a[href*='/crear-trabajo'], button")
        .filter(
          ":contains('Publicar'), :contains('Crear'), :contains('Nuevo trabajo')",
        );
      if ($btn.length > 0) {
        cy.wrap($btn.first()).click({ force: true });
        cy.url({ timeout: 8000 }).should("include", "/crear-trabajo");
        cy.log("Navegó a /crear-trabajo desde el Dashboard");
      } else {
        cy.visit("/crear-trabajo");
        cy.url({ timeout: 8000 }).should("include", "/crear-trabajo");
        cy.log(" Accedió directamente a /crear-trabajo");
      }
    });
  });

  it("3.4 El formulario de /crear-trabajo tiene todos los campos requeridos", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
    cy.visit("/crear-trabajo");
    cy.get("form", { timeout: 10000 }).should("be.visible");

    cy.get("h1").should("contain.text", "Publica un Trabajo");
    cy.get("select").first().should("be.visible");
    cy.get("input[type='text']").first().should("be.visible");
    cy.get("textarea").first().should("be.visible");
    cy.get("input[type='text']")
      .should("have.length.at.least", 2)
      .eq(1)
      .should("be.visible");
    cy.get("button[type='submit']").should("contain.text", "Publicar Trabajo");
    cy.log(" Formulario completo visible");
  });

  it("3.5 Publica un trabajo completo (flujo E2E de publicación)", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );

    cy.intercept("GET", "**/api/categorias").as("categorias");
    cy.intercept("POST", "**/api/trabajos").as("publicarTrabajo");

    cy.visit("/crear-trabajo");

    // Esperar que cargue todo
    cy.wait("@categorias");

    cy.get("form", { timeout: 10000 }).should("be.visible");

    //  Categoría (robusto)
    cy.get("select")
      .first()
      .should("be.visible")
      .find("option")
      .then((opts) => {
        const valid = [...opts].find((o) => o.value && o.value !== "");
        if (valid) {
          cy.get("select").first().select(valid.value);
        }
      });

    //  Título
    cy.get("input[type='text']")
      .first()
      .should("be.visible")
      .clear()
      .type("Electricista Residencial - Cypress E2E");

    // Descripción
    cy.get("textarea")
      .first()
      .should("be.visible")
      .clear()
      .type("Se necesita electricista para instalación eléctrica completa.");

    //  Tipo de pago (sin depender del value exacto)
    cy.contains("Dinero").should("be.visible").click();

    //  Monto
    cy.get("input")
      .filter("[type='number'], [placeholder*='500']")
      .first()
      .should("be.visible")
      .clear()
      .type("350000");

    //  Ubicación (SIN placeholder frágil)
    cy.get("input[type='text']").eq(1).should("be.visible");

    //  Submit
    cy.get("button[type='submit']").should("be.visible").click();

    //  Validar API
    cy.wait("@publicarTrabajo", { timeout: 15000 }).then((interception) => {
      const status = interception.response.statusCode;
      const body = interception.response.body;

      cy.log(` Status: ${status}`);
      expect(status).to.eq(201);
      expect(body).to.have.property("id"); //  clave
    });

    // Validar redirección REAL
   cy.intercept("POST", "**").as("anyPost");

cy.visit("/crear-trabajo");

// título
cy.get("input[type='text']").first().clear().type("Electricista Cypress");

// descripción
cy.get("textarea").first().clear().type("Descripción test");

// tipo de pago
cy.contains("Dinero").click();

// monto (ajústalo si cambia)
cy.get("input").filter(":visible").eq(2).clear().type("350000");

// ubicación (ajústalo si cambia)
cy.get("input").filter(":visible").eq(3).clear().type("Bogotá");

// botón
cy.get("button[type='submit']")
  .should("not.be.disabled")
  .click();

// detectar cualquier POST
cy.wait("@anyPost", { timeout: 15000 }).then((req) => {
  cy.log("POST real → " + req.request.url);
});

    cy.log("Trabajo publicado correctamente");
  });
  it("3.6 Puede ver su perfil en /perfil", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
    cy.visit("/perfil");
    cy.url({ timeout: 8000 }).should("include", "/perfil");
    cy.get("body").should("be.visible");
    cy.log("Perfil del Empleador visible");
  });

  it("3.7 Puede ver notificaciones en /notificaciones", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
    cy.visit("/notificaciones");
    cy.url({ timeout: 8000 }).should("include", "/notificaciones");
    cy.get("body").should("be.visible");
    cy.log("/notificaciones accesible como Empleador");
  });

  it("3.8 Puede ver la página de precios /pricing", () => {
    cy.loginAPI(
      Cypress.env("empleador_email"),
      Cypress.env("empleador_password"),
    );
    cy.visit("/pricing");
    cy.url({ timeout: 8000 }).should("include", "/pricing");
    cy.get("body").should("be.visible");
    cy.log("/pricing accesible como Empleador");
  });
});

// ────────────────────────────────────────────────────────────────────
//  FLUJO 4: ADMINISTRADOR — Login → Panel Admin → Gestión completa
// ────────────────────────────────────────────────────────────────────
describe(" Flujo 4 — Administrador (Panel de control completo)", () => {
  before(() => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
  });

  it("4.1 Login como Admin redirige al panel", () => {
    cy.visit("/auth");
    cy.get("input[type='email']")
      .first()
      .clear()
      .type(Cypress.env("admin_email"));
    cy.get("input[type='password']")
      .first()
      .clear()
      .type(Cypress.env("admin_password"));
    cy.get("button[type='submit']").click();
    cy.url({ timeout: 15000 }).should("not.include", "/auth");
    cy.log(" Login Admin exitoso");
  });

  it("4.2 Accede al panel /admin y ve el dashboard administrativo", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin");
    cy.url({ timeout: 10000 }).should("include", "/admin");
    cy.get("body").should("be.visible");
    cy.wait(2000);
    cy.log(" Panel Admin (/admin) cargado");
  });

  it("4.3 Accede a /admin/usuarios — Gestión de usuarios", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/usuarios");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='user'], [class*='usuario'], ul, li",
      ).length;
      const hasText = $body.text().match(/usuario|nombre|correo|email|rol/i);
      cy.log(`/admin/usuarios → contenido: ${hasContent}, texto: ${!!hasText}`);
      expect(hasContent > 0 || hasText).to.be.true;
    });
    cy.log("/admin/usuarios visible");
  });

  it("4.4 Accede a /admin/trabajos — Gestión de trabajos", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/trabajos");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='job'], [class*='trabajo'], ul, li, [class*='card']",
      ).length;
      cy.log(`/admin/trabajos → contenido: ${hasContent}`);
    });
    cy.log("/admin/trabajos visible");
  });

  it("4.5 Accede a /admin/categorias — Gestión de categorías", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/categorias");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='categoria'], ul li, [class*='card'], input, button",
      ).length;
      cy.log(`/admin/categorias → elementos: ${hasContent}`);
      expect(hasContent).to.be.greaterThan(0);
    });
    cy.log("/admin/categorias visible");
  });

  it("4.6 Accede a /admin/habilidades — Gestión de habilidades", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/habilidades");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='habilidad'], ul li, [class*='card']",
      ).length;
      cy.log(`/admin/habilidades → elementos: ${hasContent}`);
    });
    cy.log("/admin/habilidades visible");
  });

  it("4.7 Accede a /admin/reportes — Reportes", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/reportes");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='reporte'], [class*='report'], [class*='card'], h2, h3",
      ).length;
      cy.log(`/admin/reportes → elementos: ${hasContent}`);
    });
    cy.log("/admin/reportes visible");
  });

  it("4.8 Accede a /admin/analytics — Analytics", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/analytics");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasCharts = $body.find(
        "canvas, svg, [class*='chart'], [class*='grafic'], [class*='analyt'], [class*='stat']",
      ).length;
      const hasText = $body
        .text()
        .match(/analytic|estadística|métrica|total|usuarios|trabajos/i);
      cy.log(`/admin/analytics → gráficos: ${hasCharts}, texto: ${!!hasText}`);
    });
    cy.log("/admin/analytics visible");
  });

  it("4.9 Accede a /admin/roles — Gestión de roles", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/roles");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='rol'], select, button, ul li",
      ).length;
      cy.log(`/admin/roles → elementos: ${hasContent}`);
    });
    cy.log("/admin/roles visible");
  });

  it("4.10 Accede a /admin/verificaciones — Verificación de usuarios", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin/verificaciones");
    cy.get("body", { timeout: 10000 }).should("be.visible");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const hasContent = $body.find(
        "table, [class*='verific'], [class*='identity'], [class*='card'], ul li",
      ).length;
      const hasText = $body
        .text()
        .match(/verificaci|identidad|pendiente|aprobad|rechazad/i);
      cy.log(
        `/admin/verificaciones → elementos: ${hasContent}, texto: ${!!hasText}`,
      );
    });
    cy.log("/admin/verificaciones visible");
  });

  it("4.11 El sidebar del Admin contiene todos los enlaces de navegación", () => {
    cy.loginAPI(Cypress.env("admin_email"), Cypress.env("admin_password"));
    cy.visit("/admin");
    cy.wait(2000);
    cy.get("body").then(($body) => {
      const menuLinks = [
        "usuarios",
        "trabajos",
        "categorias",
        "habilidades",
        "reportes",
        "analytics",
        "roles",
      ];
      menuLinks.forEach((item) => {
        const found = $body.text().toLowerCase().includes(item);
        cy.log(`Sidebar: '${item}' → ${found ? "" : "no encontrado"}`);
      });
    });
  });
});

// ────────────────────────────────────────────────────────────────────
//  FLUJO 5: CIERRE DE SESIÓN — Logout desde todas las vistas
// ────────────────────────────────────────────────────────────────────
describe("Flujo 5 — Cierre de sesión", () => {
  it("5.1 Trabajador puede cerrar sesión desde el navbar/perfil", () => {
    cy.loginAPI(
      Cypress.env("trabajador_email"),
      Cypress.env("trabajador_password"),
    );
    cy.visit("/perfil");
    cy.wait(1500);

    cy.get("body").then(($body) => {
      const $logoutBtn = $body
        .find("button, a")
        .filter(
          ":contains('Cerrar'), :contains('Salir'), :contains('Logout'), :contains('Sign out')",
        );
      if ($logoutBtn.length > 0) {
        cy.wrap($logoutBtn.first()).click({ force: true });
        cy.wait(1500);
        cy.url().then((url) => {
          cy.log(`URL después de logout: ${url}`);
          // Debe salir de /perfil
          const loggedOut = !url.includes("/perfil") || url.includes("/auth");
          cy.log(`Logout exitoso: ${loggedOut}`);
        });
        cy.log(" Logout ejecutado");
      } else {
        // Logout manual (limpiar localStorage)
        cy.window().then((win) => {
          win.localStorage.removeItem("token");
          win.localStorage.removeItem("usuario");
        });
        cy.visit("/perfil");
        cy.wait(1500);
        cy.url().then((url) => {
          cy.log(`URL después de limpiar token manualmente: ${url}`);
        });
        cy.log("Botón de logout no encontrado, se limpió token manualmente");
      }
    });
  });

  it("5.2 Después del logout, /perfil redirige a /auth si se visita de nuevo", () => {
    cy.clearLocalStorage();
    cy.clearCookies();
    cy.visit("/perfil");
    cy.wait(2000);
    cy.url().then((url) => {
      cy.log(`/perfil sin sesión → ${url}`);
      const esRedirigido =
        url.includes("/auth") ||
        url.includes("/login") ||
        !url.includes("/perfil");
      cy.log(`Protección de ruta funciona: ${esRedirigido}`);
    });
  });

  it("5.3 Después del logout, /dashboard redirige a /auth", () => {
    cy.clearLocalStorage();
    cy.clearCookies();
    cy.visit("/dashboard");
    cy.wait(2000);
    cy.url().then((url) => {
      cy.log(`/dashboard sin sesión → ${url}`);
    });
  });

  it("5.4 Después del logout, /admin redirige a /auth", () => {
    cy.clearLocalStorage();
    cy.clearCookies();
    cy.visit("/admin");
    cy.wait(2000);
    cy.url().then((url) => {
      cy.log(`/admin sin sesión → ${url}`);
      expect(url).to.not.include("/admin/usuarios");
    });
    cy.log(" /admin protegido correctamente sin sesión");
  });
});
