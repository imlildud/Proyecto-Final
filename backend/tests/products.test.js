import "dotenv/config";
import request from "supertest";
import app from "../src/app.js";
import { pool, sequelize } from "../src/config/db.js";
import Product from "../src/models/Product.js";
import {
  prepararUsuarios,
  crearUsuarioDePrueba,
  iniciarSesion,
  limpiarUsuarios,
} from "./helpers/authHelper.js";

const valido = {
  name: "Producto prueba HU03",
  price: 150,
  image: "https://picsum.photos/seed/test/400/300",
};

let createdProductId;

// Las rutas de escritura requieren una sesión de administrador.
let admin;
const readOnlyOriginal = process.env.READ_ONLY;

beforeAll(async () => {
  process.env.READ_ONLY = "false";
  await prepararUsuarios();
  const usuario = await crearUsuarioDePrueba("admin");
  admin = await iniciarSesion(usuario);
});

afterAll(async () => {
  if (createdProductId) {
    await Product.destroy({ where: { id: createdProductId } });
  }
  await limpiarUsuarios();
  if (readOnlyOriginal === undefined) delete process.env.READ_ONLY;
  else process.env.READ_ONLY = readOnlyOriginal;
  await sequelize.close();
  await pool.end();
});

describe("API /api/products - Jornada 2 (HU02 Alta)", () => {
  test("POST /api/products - Crear un producto válido y responder 201", async () => {
    const newProduct = {
      name: "  Teclado Mecánico RGB  ",
      price: 1299.5,
      image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3",
    };

    const res = await admin.post("/api/products").send(newProduct);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Teclado Mecánico RGB");
    expect(res.body.data.price).toBe(1299.5);

    createdProductId = res.body.data.id;
  });

  test("POST /api/products - Rechaza el preciocon 400, por ser negativo", async () => {
    const invalidProduct = {
      name: "Mouse Gamer",
      price: -50,
      image: "https://images.unsplash.com/photo-1527814050087-3793815479db",
    };

    const res = await admin.post("/api/products").send(invalidProduct);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("POST /api/products - Rechaza URL inválida con 400, no es el formato URL", async () => {
    const invalidUrlProduct = {
      name: "Monitor 24",
      price: 3500,
      image: "no-es-una-url",
    };

    const res = await admin.post("/api/products").send(invalidUrlProduct);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe("PUT /api/products/:id", () => {
  it("ID inexistente responde 404", async () => {
    const res = await admin.put("/api/products/999999").send(valido);
    expect(res.status).toBe(404);
  });

  it("edición válida responde 200 y persiste", async () => {
    const creado = await admin.post("/api/products").send(valido);
    const id = creado.body.data.id;
    const res = await admin
      .put(`/api/products/${id}`)
      .send({ ...valido, name: "Nombre editado" });
    expect(res.status).toBe(200);
    const check = await request(app).get(`/api/products/${id}`);
    expect(check.body.data.name).toBe("Nombre editado");
    await Product.destroy({ where: { id } });
  });
});

describe("DELETE /api/products/:id", () => {
  it("elimina un producto y luego responde 404", async () => {
    const creado = await admin.post("/api/products").send(valido);
    const id = creado.body.data.id;

    const res = await admin.delete(`/api/products/${id}`);
    expect(res.status).toBe(200);

    const check = await request(app).get(`/api/products/${id}`);
    expect(check.status).toBe(404);

    const otra = await admin.delete(`/api/products/${id}`);
    expect(otra.status).toBe(404);
  });
});