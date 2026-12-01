// Login con roles: 401 sin sesión, 403 con sesión pero sin permiso, y administrador autorizado.
import "dotenv/config";
import crypto from "node:crypto";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "../src/config/db.js";
import {
  prepararUsuarios,
  crearUsuarioDePrueba,
  iniciarSesion,
  limpiarUsuarios,
  PASSWORD_DE_PRUEBA,
} from "./helpers/authHelper.js";

const valido = {
  name: "Producto de prueba de login",
  price: 100,
  image: "https://picsum.photos/seed/login/400/300",
};

let adminUser;
let visitanteUser;
const readOnlyOriginal = process.env.READ_ONLY;
const idsCreados = [];

beforeAll(async () => {
  process.env.READ_ONLY = "false";
  await prepararUsuarios();
  adminUser = await crearUsuarioDePrueba("admin");
  visitanteUser = await crearUsuarioDePrueba("visitante");
});

afterAll(async () => {
  if (idsCreados.length) await pool.query("DELETE FROM products WHERE id = ANY($1)", [idsCreados]);
  await limpiarUsuarios();
  if (readOnlyOriginal === undefined) delete process.env.READ_ONLY;
  else process.env.READ_ONLY = readOnlyOriginal;
  await pool.end();
});

async function totalProductos() {
  const res = await request(app).get("/api/products");
  return res.body.data.length;
}

describe("Consulta pública", () => {
  test("GET /api/products sin sesión responde 200", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe("Sin sesión: 401", () => {
  test("POST sin sesión responde 401 y no crea ningún registro", async () => {
    const antes = await totalProductos();
    const res = await request(app).post("/api/products").send(valido);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(await totalProductos()).toBe(antes);
  });

  test("PUT y DELETE sin sesión responden 401", async () => {
    const put = await request(app).put("/api/products/1").send(valido);
    const del = await request(app).delete("/api/products/1");
    expect(put.status).toBe(401);
    expect(del.status).toBe(401);
  });
});

describe("Inicio de sesión", () => {
  test("credenciales correctas: 200, devuelve el rol y NO devuelve el hash", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: adminUser.email, password: adminUser.password });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id: adminUser.id, email: adminUser.email, role: "admin" });
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash|scrypt/i);
  });

  test("el correo no distingue mayúsculas", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: adminUser.email.toUpperCase(), password: adminUser.password });
    expect(res.status).toBe(200);
  });

  test("correo inexistente y contraseña incorrecta dan 401 con EL MISMO mensaje", async () => {
    const noExiste = await request(app)
      .post("/api/auth/login")
      .send({ email: `nadie-${crypto.randomBytes(4).toString("hex")}@test.local`, password: "lo-que-sea-123" });
    const claveMal = await request(app)
      .post("/api/auth/login")
      .send({ email: adminUser.email, password: "clave-incorrecta-123" });
    expect(noExiste.status).toBe(401);
    expect(claveMal.status).toBe(401);
    expect(noExiste.body.message).toBe(claveMal.body.message);
  });

  test("sin correo o sin contraseña responde 400", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: adminUser.email });
    expect(res.status).toBe(400);
  });

  test("tras 5 intentos fallidos se bloquea temporalmente (429), incluso con la clave correcta", async () => {
    const usuario = await crearUsuarioDePrueba("visitante");
    for (let i = 0; i < 5; i++) {
      const r = await request(app).post("/api/auth/login").send({ email: usuario.email, password: "mala-clave-123" });
      expect(r.status).toBe(401);
    }
    const bloqueado = await request(app)
      .post("/api/auth/login")
      .send({ email: usuario.email, password: usuario.password });
    expect(bloqueado.status).toBe(429);
    expect(Number(bloqueado.headers["retry-after"])).toBeGreaterThan(0);
  });

  test("la cookie de sesión es HttpOnly y SameSite=Strict, y Secure solo con https", async () => {
    const http = await request(app).post("/api/auth/login").send({ email: adminUser.email, password: adminUser.password });
    const cookieHttp = http.headers["set-cookie"].find((c) => c.startsWith("sid="));
    expect(cookieHttp).toMatch(/HttpOnly/i);
    expect(cookieHttp).toMatch(/SameSite=Strict/i);
    expect(cookieHttp).not.toMatch(/Secure/i);

    // Detrás del proxy de Render llega este encabezado
    const https = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-Proto", "https")
      .send({ email: adminUser.email, password: adminUser.password });
    const cookieHttps = https.headers["set-cookie"].find((c) => c.startsWith("sid="));
    expect(cookieHttps).toMatch(/Secure/i);
  });
});

describe("Usuario autenticado sin permiso: 403", () => {
  test("un visitante con sesión no puede crear, editar ni eliminar, pero sí consultar", async () => {
    const visitante = await iniciarSesion(visitanteUser);
    const antes = await totalProductos();

    const post = await visitante.post("/api/products").send(valido);
    const put = await visitante.put("/api/products/1").send(valido);
    const del = await visitante.delete("/api/products/1");
    const get = await visitante.get("/api/products");

    expect(post.status).toBe(403);
    expect(put.status).toBe(403);
    expect(del.status).toBe(403);
    expect(get.status).toBe(200);
    expect(await totalProductos()).toBe(antes);
  });
});

describe("Administrador autorizado", () => {
  test("puede crear (201), editar (200) y eliminar (200); con un ID inexistente, 404", async () => {
    const admin = await iniciarSesion(adminUser);

    const creado = await admin.post("/api/products").send(valido);
    expect(creado.status).toBe(201);
    const id = creado.body.data.id;
    idsCreados.push(id);

    const editado = await admin.put(`/api/products/${id}`).send({ ...valido, name: "Nombre editado por admin" });
    expect(editado.status).toBe(200);

    const borrado = await admin.delete(`/api/products/${id}`);
    expect(borrado.status).toBe(200);

    expect((await admin.put("/api/products/999999").send(valido)).status).toBe(404);
    expect((await admin.delete("/api/products/999999")).status).toBe(404);
  });
});

describe("GET /api/auth/me y cierre de sesión", () => {
  test("me responde data null sin sesión y el usuario con sesión", async () => {
    const anonimo = await request(app).get("/api/auth/me");
    expect(anonimo.status).toBe(200);
    expect(anonimo.body.data).toBeNull();

    const admin = await iniciarSesion(adminUser);
    const conSesion = await admin.get("/api/auth/me");
    expect(conSesion.body.data.role).toBe("admin");
  });

  test("al cerrar sesión la cookie vieja ya no sirve (la sesión se destruye en el servidor)", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: adminUser.email, password: adminUser.password });
    const cookie = login.headers["set-cookie"].find((c) => c.startsWith("sid=")).split(";")[0];

    // Con la cookie, el admin puede escribir
    const ok = await request(app).post("/api/products").set("Cookie", cookie).send(valido);
    expect(ok.status).toBe(201);
    idsCreados.push(ok.body.data.id);

    await request(app).post("/api/auth/logout").set("Cookie", cookie).expect(200);

    // Reenviamos la cookie anterior a mano: ya no debe funcionar
    const despues = await request(app).post("/api/products").set("Cookie", cookie).send(valido);
    expect(despues.status).toBe(401);
  });

  test("si borran la cuenta, la sesión abierta deja de funcionar enseguida", async () => {
    const temporal = await crearUsuarioDePrueba("admin");
    const agente = await iniciarSesion(temporal);
    await pool.query("DELETE FROM users WHERE id = $1", [temporal.id]);
    const res = await agente.post("/api/products").send(valido);
    expect(res.status).toBe(401);
  });

  test("si le quitan el rol de admin, pierde el permiso al instante", async () => {
    const temporal = await crearUsuarioDePrueba("admin");
    const agente = await iniciarSesion(temporal);
    await pool.query("UPDATE users SET role = 'visitante' WHERE id = $1", [temporal.id]);
    const res = await agente.post("/api/products").send(valido);
    expect(res.status).toBe(403);
  });
});

describe("Modo de solo consulta general (READ_ONLY=true)", () => {
  afterEach(() => {
    process.env.READ_ONLY = "false";
  });

  test("se puede iniciar sesión, pero escribir sigue bloqueado con 403", async () => {
    process.env.READ_ONLY = "true";
    const admin = request.agent(app);
    const login = await admin.post("/api/auth/login").send({ email: adminUser.email, password: adminUser.password });
    expect(login.status).toBe(200);
    const res = await admin.post("/api/products").send(valido);
    expect(res.status).toBe(403);
  });
});

test("las contraseñas se guardan como hash scrypt, nunca en texto plano", async () => {
  const { rows } = await pool.query("SELECT password_hash FROM users WHERE id = $1", [adminUser.id]);
  expect(rows[0].password_hash.startsWith("scrypt$")).toBe(true);
  expect(rows[0].password_hash).not.toContain(PASSWORD_DE_PRUEBA);
});
