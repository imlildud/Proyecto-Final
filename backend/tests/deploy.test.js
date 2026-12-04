import "dotenv/config";
import request from "supertest";
import app from "../src/app.js";
import { pool, sequelize } from "../src/config/db.js";

const valido = {
  name: "Producto que no debe guardarse",
  price: 100,
  image: "https://picsum.photos/seed/readonly/400/300",
};

const readOnlyOriginal = process.env.READ_ONLY;

afterEach(() => {
  // Restaura READ_ONLY para las demás pruebas.
  if (readOnlyOriginal === undefined) delete process.env.READ_ONLY;
  else process.env.READ_ONLY = readOnlyOriginal;
});

afterAll(async () => {
  await sequelize.close();
  await pool.end();
});

describe("HU05 - API lista para publicarse", () => {
  test("GET /api/health responde 200 y confirma la conexión a PostgreSQL", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBe("connected");
  });

  test("GET /api/config informa si el catálogo es de solo consulta", async () => {
    process.env.READ_ONLY = "false";
    const abierto = await request(app).get("/api/config");
    expect(abierto.body.data.readOnly).toBe(false);

    process.env.READ_ONLY = "true";
    const cerrado = await request(app).get("/api/config");
    expect(cerrado.body.data.readOnly).toBe(true);
  });

  test("una ruta /api inexistente responde 404 en JSON", async () => {
    const res = await request(app).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("rechaza escrituras desde otro origen", async () => {
    const res = await request(app)
      .post("/api/products")
      .set("Origin", "https://sitio-no-autorizado.example")
      .send(valido);
    expect(res.status).toBe(403);
  });
});

describe("HU05 - modo solo consulta (READ_ONLY=true)", () => {
  beforeEach(() => {
    process.env.READ_ONLY = "true";
  });

  test("la consulta pública sigue funcionando", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test("POST responde 403 y no crea ningún registro", async () => {
    const antes = await request(app).get("/api/products");
    const res = await request(app).post("/api/products").send(valido);
    const despues = await request(app).get("/api/products");

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(despues.body.data.length).toBe(antes.body.data.length);
  });

  test("PUT y DELETE también responden 403", async () => {
    const put = await request(app).put("/api/products/1").send(valido);
    const del = await request(app).delete("/api/products/1");
    expect(put.status).toBe(403);
    expect(del.status).toBe(403);
  });
});
