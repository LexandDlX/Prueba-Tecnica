import express from "express";
import axios from "axios";
import cors from "cors";

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

/* ====================================
   🔐 LOGIN — Autenticación con DummyJSON
   ==================================== */
app.post("/api/login", async (req, res) => {
  try {
    const response = await axios.post("https://dummyjson.com/auth/login", req.body, {
      headers: { "Content-Type": "application/json" },
    });
    res.json(response.data);
  } catch (error) {
    console.error("Error al hacer login:", error.response?.data || error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { message: "Error al iniciar sesión" });
  }
});

/* ====================================
   📦 CRUD Productos — Proxy hacia DummyJSON
   ==================================== */
const baseUrl = "https://dummyjson.com/products";

// Listar productos
app.get("/api/products", async (req, res) => {
  try {
    const { limit = 10, skip = 0 } = req.query;
    const response = await axios.get(`${baseUrl}?limit=${limit}&skip=${skip}`);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener productos" });
  }
});

// Agregar producto
app.post("/api/products/add", async (req, res) => {
  try {
    const response = await axios.post(`${baseUrl}/add`, req.body, {
      headers: { "Content-Type": "application/json" },
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ message: "Error al agregar producto" });
  }
});

// Actualizar producto
app.put("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const response = await axios.put(`${baseUrl}/${id}`, req.body, {
      headers: { "Content-Type": "application/json" },
    });
    res.json(response.data);
  } catch (error) {
    console.error("Error al editar producto:", error.message);
    res.status(404).json({ message: `Producto con id ${req.params.id} no encontrado` });
  }
});

// Eliminar producto
app.delete("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const response = await axios.delete(`${baseUrl}/${id}`);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ message: "Error al eliminar producto" });
  }
});

app.listen(PORT, () => console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`));
);