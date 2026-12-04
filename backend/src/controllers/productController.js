import Product from "../models/Product.js";
import { createProductSchema } from "../schemas/productSchema.js";

export const getProducts = async (request, response) => {
  try {
    const products = await Product.findAll({
      attributes: ["id", "name", "price", "image"],
      order: [["id", "DESC"]],
    });
    response.status(200).json({ success: true, data: products });
  } catch (error) {
    console.error("Error en getProducts:", error);
    response.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};

export const createProduct = async (request, response) => {
  const validationResult = createProductSchema.safeParse(request.body);

  if (!validationResult.success) {
    return response.status(400).json({
      success: false,
      message: "Datos de producto inválidos",
      errors: validationResult.error.flatten().fieldErrors,
    });
  }

  const { name, price, image } = validationResult.data;

  try {
    const createdProduct = await Product.create({ name, price, image });
    response.status(201).json({ success: true, data: createdProduct });
  } catch (error) {
    console.error("Error en createProduct:", error);
    response.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};

export const getProductById = async (request, response) => {
  const productId = Number(request.params.id);
  if (!Number.isInteger(productId)) {
    return response.status(400).json({ success: false, message: "ID inválido" });
  }

  try {
    const product = await Product.findByPk(productId, {
      attributes: ["id", "name", "price", "image"],
    });
    if (!product) {
      return response.status(404).json({
        success: false,
        message: "Producto no encontrado",
      });
    }
    response.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error("Error en getProductById:", error);
    response.status(500).json({
      success: false,
      message: "Error al obtener el producto",
    });
  }
};

export const updateProduct = async (request, response) => {
  const productId = Number(request.params.id);
  if (!Number.isInteger(productId)) {
    return response.status(400).json({ success: false, message: "ID inválido" });
  }

  const validationResult = createProductSchema.safeParse(request.body);
  if (!validationResult.success) {
    return response.status(400).json({
      success: false,
      message: "Datos de producto inválidos",
      errors: validationResult.error.flatten().fieldErrors,
    });
  }

  const updatedProductData = validationResult.data;
  try {
    const product = await Product.findByPk(productId);
    if (!product) {
      return response.status(404).json({
        success: false,
        message: "Producto no encontrado",
      });
    }

    await product.update(updatedProductData);
    response.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error("Error en updateProduct:", error);
    response.status(500).json({
      success: false,
      message: "Error al actualizar el producto",
    });
  }
};

export const deleteProduct = async (request, response) => {
  const productId = Number(request.params.id);
  if (!Number.isInteger(productId)) {
    return response.status(400).json({ success: false, message: "ID inválido" });
  }

  try {
    const deletedProductCount = await Product.destroy({
      where: { id: productId },
    });
    if (deletedProductCount === 0) {
      return response.status(404).json({
        success: false,
        message: "Producto no encontrado",
      });
    }

    response.status(200).json({
      success: true,
      message: "Producto eliminado",
    });
  } catch (error) {
    console.error("Error en deleteProduct:", error);
    response.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};