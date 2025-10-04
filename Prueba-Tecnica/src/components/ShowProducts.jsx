import React, { useEffect, useState } from "react";
import axios from "axios";
import { showAlert } from "../functions";

const ShowProducts = () => {
  const url = "http://localhost:5000/api/products";

  // Estados
  const [products, setProducts] = useState([]);
  const [localProducts, setLocalProducts] = useState([]);
  const [id, setId] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [rating, setRating] = useState("");
  const [stock, setStock] = useState("");
  const [isDraftChecked, setIsDraftChecked] = useState(false); // Soft Insert / Soft Update
  const [operation, setOperation] = useState(1);
  const [modalTitle, setModalTitle] = useState("");

  // Control visual
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deletedIds, setDeletedIds] = useState([]);
  const [showDeleted, setShowDeleted] = useState(false);

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage, setProductsPerPage] = useState(6);

  useEffect(() => {
    getProducts();
    const saved = JSON.parse(localStorage.getItem("localProducts") || "[]");
    setLocalProducts(saved);
  }, []);

  // === Obtener productos del servidor ===
  const getProducts = async () => {
    try {
      const res = await axios.get(url);
      setProducts(res.data.products || []);
    } catch (error) {
      console.error("Error al obtener productos:", error);
      showAlert("No se pudo conectar al servidor ❌", "error");
    }
  };

  // === Abrir modal ===
  const openModal = (op, product = null) => {
    setId("");
    setThumbnail("");
    setTitle("");
    setCategory("");
    setPrice("");
    setRating("");
    setStock("");
    setIsDraftChecked(false);
    setOperation(op);

    if (op === 1) {
      setModalTitle("Agregar Producto");
    } else if (op === 2 && product) {
      setModalTitle("Editar Producto");
      setId(product.id);
      setThumbnail(product.thumbnail || "");
      setTitle(product.title || "");
      setCategory(product.category || "");
      setPrice(String(product.price ?? ""));
      setRating(String(product.rating ?? ""));
      setStock(String(product.stock ?? ""));
    }

    setTimeout(() => document.getElementById("nombre")?.focus(), 300);
  };

  // === Validar antes de guardar ===
  const validar = () => {
    if (title.trim() === "")
      return showAlert("Ingrese el nombre del producto", "warning", "nombre");
    if (category.trim() === "")
      return showAlert("Ingrese la categoría del producto", "warning", "categoria");
    if (price === "" || isNaN(Number(price)))
      return showAlert("Ingrese el precio del producto", "warning", "precio");
    if (rating === "" || isNaN(Number(rating)))
      return showAlert("Ingrese la valoración del producto", "warning", "valoracion");
    if (stock === "" || isNaN(Number(stock)))
      return showAlert("Ingrese el stock del producto", "warning", "stock");

    const parametros = {
      thumbnail,
      title,
      category,
      price: parseFloat(price),
      rating: parseFloat(rating),
      stock: parseInt(stock, 10),
    };

    if (isDraftChecked) {
      if (operation === 1) guardarLocal(parametros);
      else actualizarLocal(parametros);
      return;
    }

    const metodo = operation === 1 ? "POST" : "PUT";
    enviarSolicitud(metodo, parametros);
  };

  // === Enviar solicitud ===
  const enviarSolicitud = async (metodo, parametros) => {
    try {
      const endpoint = metodo === "POST" ? `${url}/add` : `${url}/${id}`;
      await axios({
        method: metodo,
        url: endpoint,
        data: parametros,
        headers: { "Content-Type": "application/json" },
      });

      showAlert(
        metodo === "POST"
          ? "Producto agregado correctamente ✅"
          : "Producto actualizado correctamente ✏️",
        "success"
      );
      document.getElementById("btnCerrar")?.click();
      getProducts();
    } catch (error) {
      console.warn("Servidor no disponible, guardando localmente...");
      if (metodo === "POST") guardarLocal(parametros);
      else actualizarLocal(parametros);
    }
  };

  // === Guardar localmente (Soft Insert) ===
  const guardarLocal = (producto) => {
    const nuevos = [
      ...localProducts,
      { ...producto, id: Date.now(), isLocal: true },
    ];
    setLocalProducts(nuevos);
    localStorage.setItem("localProducts", JSON.stringify(nuevos));
    showAlert("Producto guardado como borrador (soft insert) 🕓", "info");
    document.getElementById("btnCerrar")?.click();
  };

  // === Actualizar localmente (Soft Update) ===
  const actualizarLocal = (producto) => {
    const nuevos = localProducts.map((p) =>
      p.id === id ? { ...p, ...producto, updatedAt: new Date() } : p
    );

    const existe = nuevos.some((p) => p.id === id);
    const resultado = existe
      ? nuevos
      : [...nuevos, { ...producto, id, isLocal: true }];

    setLocalProducts(resultado);
    localStorage.setItem("localProducts", JSON.stringify(resultado));
    showAlert("Cambios guardados localmente (soft update) ✏️", "info");
    document.getElementById("btnCerrar")?.click();
  };

  // === Sincronizar productos locales ===
  const sincronizarLocales = async () => {
    if (localProducts.length === 0)
      return showAlert("No hay productos pendientes.", "info");
    try {
      for (const prod of localProducts) {
        if (prod.updatedAt) {
          await axios.put(`${url}/${prod.id}`, prod);
        } else {
          await axios.post(`${url}/add`, prod);
        }
      }
      localStorage.removeItem("localProducts");
      setLocalProducts([]);
      showAlert("Productos locales sincronizados correctamente ✅", "success");
      getProducts();
    } catch {
      showAlert("No se pudo sincronizar con el servidor ❌", "error");
    }
  };

  // === Soft Delete ===
  const softDeleteProduct = (product) => {
    if (!product || !product.id) return;
    setDeletedIds((prev) =>
      prev.includes(product.id) ? prev : [...prev, product.id]
    );
    showAlert("Producto marcado como eliminado 🗄️", "warning");
  };

  // === Restaurar producto ===
  const restoreProduct = (idToRestore) => {
    setDeletedIds((prev) => prev.filter((x) => x !== idToRestore));
    showAlert("Producto restaurado ✅", "success");
  };

  // === Filtrar activos / eliminados ===
  const allProducts = [...products, ...localProducts];
  const filtered = allProducts.filter((p) => {
    const isDeleted = deletedIds.includes(p.id);
    return showDeleted ? isDeleted : !isDeleted;
  });

  // === Paginación ===
  const totalPages = Math.ceil(filtered.length / productsPerPage);
  const indexOfLast = currentPage * productsPerPage;
  const indexOfFirst = indexOfLast - productsPerPage;
  const currentProducts = filtered.slice(indexOfFirst, indexOfLast);

  const nextPage = () => currentPage < totalPages && setCurrentPage(currentPage + 1);
  const prevPage = () => currentPage > 1 && setCurrentPage(currentPage - 1);

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h2 className="fw-bold mb-0">Gestión de Productos</h2>
          <small className="text-muted">Administra tu catálogo fácilmente</small>
        </div>

        <div className="d-flex gap-2">
          <button onClick={sincronizarLocales} className="btn btn-outline-success">
            Sincronizar pendientes
          </button>
          <button
            className={`btn ${showDeleted ? "btn-outline-primary" : "btn-outline-secondary"}`}
            onClick={() => setShowDeleted(!showDeleted)}
          >
            {showDeleted ? "Ver activos" : "Ver eliminados"}
          </button>

          <button
            onClick={() => openModal(1)}
            className="btn btn-primary"
            data-bs-toggle="modal"
            data-bs-target="#modalProducts"
          >
            <i className="fa-solid fa-circle-plus me-2"></i> Añadir Producto
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="table-responsive">
        <table className="table table-hover align-middle text-center">
          <thead className="table-dark">
            <tr>
              <th>#</th>
              <th>Imagen</th>
              <th>Título</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Valoración</th>
              <th>Stock</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {currentProducts.length > 0 ? (
              currentProducts.map((product, i) => (
                <tr
                  key={product.id}
                  className={`${
                    product.isLocal ? "table-warning" : ""
                  } ${deletedIds.includes(product.id) ? "table-danger" : ""}`}
                >
                  <td>{indexOfFirst + i + 1}</td>
                  <td>
                    <img
                      src={product.thumbnail}
                      alt={product.title}
                      width="90"
                      className="rounded"
                      style={{ cursor: "pointer" }}
                      data-bs-toggle="modal"
                      data-bs-target="#modalDetails"
                      onClick={() => setSelectedProduct(product)}
                    />
                  </td>
                  <td>{product.title}</td>
                  <td>{product.category}</td>
                  <td>${product.price}</td>
                  <td>{product.rating} ⭐</td>
                  <td>{product.stock}</td>
                  <td className="d-flex justify-content-center gap-2 flex-wrap">
                    {!showDeleted ? (
                      <>
                        <button
                          onClick={() => setSelectedProduct(product)}
                          className="btn btn-info btn-sm"
                          data-bs-toggle="modal"
                          data-bs-target="#modalDetails"
                        >
                          <i className="fa-solid fa-eye"></i>
                        </button>
                        {!product.isLocal && (
                          <button
                            onClick={() => openModal(2, product)}
                            className="btn btn-warning btn-sm"
                            data-bs-toggle="modal"
                            data-bs-target="#modalProducts"
                          >
                            <i className="fa-solid fa-edit"></i>
                          </button>
                        )}
                        <button
                          onClick={() => softDeleteProduct(product)}
                          className="btn btn-outline-danger btn-sm"
                        >
                          <i className="fa-solid fa-ban"></i>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => restoreProduct(product.id)}
                        className="btn btn-success btn-sm"
                      >
                        <i className="fa-solid fa-rotate-left"></i>
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="text-muted py-4">
                  No hay productos para mostrar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Controles de paginación */}
      {totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center mt-3">
          <div>
            <button
              className="btn btn-outline-secondary me-2"
              disabled={currentPage === 1}
              onClick={prevPage}
            >
              ← Anterior
            </button>
            <button
              className="btn btn-outline-secondary"
              disabled={currentPage === totalPages}
              onClick={nextPage}
            >
              Siguiente →
            </button>
          </div>
          <div>
            Página {currentPage} de {totalPages}
            <select
              className="form-select d-inline-block ms-2"
              style={{ width: 110 }}
              value={productsPerPage}
              onChange={(e) => {
                setProductsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={5}>5</option>
              <option value={6}>6</option>
              <option value={8}>8</option>
              <option value={10}>10</option>
            </select>
          </div>
        </div>
      )}

      {/* Modal agregar/editar */}
      <div id="modalProducts" className="modal fade" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{modalTitle}</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              {/* Inputs */}
              {["thumbnail", "title", "category", "price", "rating", "stock"].map((field, i) => (
                <div key={i} className="input-group mb-3">
                  <span className="input-group-text">
                    <i
                      className={`fa-solid ${
                        field === "thumbnail"
                          ? "fa-image"
                          : field === "title"
                          ? "fa-gift"
                          : field === "category"
                          ? "fa-tag"
                          : field === "price"
                          ? "fa-dollar-sign"
                          : field === "rating"
                          ? "fa-star"
                          : "fa-boxes-stacked"
                      }`}
                    ></i>
                  </span>
                  <input
                    type={field === "price" ? "number" : "text"}
                    className="form-control"
                    placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                    value={eval(field)}
                    onChange={(e) =>
                      eval(`set${field.charAt(0).toUpperCase() + field.slice(1)}(e.target.value)`)
                    }
                  />
                </div>
              ))}

              {/* Checkbox Soft Insert / Soft Update */}
              <div className="form-check mb-3 text-center">
                <input
                  className="form-check-input me-2"
                  type="checkbox"
                  id="isDraft"
                  checked={isDraftChecked}
                  onChange={() => setIsDraftChecked(!isDraftChecked)}
                />
                <label htmlFor="isDraft" className="form-check-label">
                  {operation === 1
                    ? "Guardar como borrador (Soft Insert)"
                    : "Editar como borrador (Soft Update)"}
                </label>
              </div>

              <div className="d-grid">
                <button onClick={validar} className="btn btn-success">
                  <i className="fa-solid fa-floppy-disk me-2"></i> Guardar
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <button
                id="btnCerrar"
                type="button"
                className="btn btn-secondary"
                data-bs-dismiss="modal"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Detalles */}
      <div className="modal fade" id="modalDetails" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-lg modal-dialog-centered">
          <div className="modal-content">
            {selectedProduct && (
              <>
                <div className="modal-header bg-primary text-white">
                  <h5 className="modal-title">{selectedProduct.title}</h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    data-bs-dismiss="modal"
                  ></button>
                </div>
                <div className="modal-body text-center">
                  <img
                    src={selectedProduct.thumbnail}
                    alt={selectedProduct.title}
                    className="img-fluid rounded mb-3"
                    style={{ maxHeight: 300, objectFit: "cover" }}
                  />
                  <p className="text-muted">
                    {selectedProduct.description || "Sin descripción."}
                  </p>
                  <p><strong>Precio:</strong> ${selectedProduct.price}</p>
                  <p><strong>Valoración:</strong> {selectedProduct.rating} ⭐</p>
                  <p><strong>Stock:</strong> {selectedProduct.stock}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShowProducts;






