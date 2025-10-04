import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import ThemeToggle from "./ThemeToggle";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);

  useEffect(() => {
    axios.get(`https://dummyjson.com/products/${id}`).then(res => setProduct(res.data));
  }, [id]);

  if (!product) return <p className="text-center mt-5">Cargando producto...</p>;

  return (
    <div className="container mt-4">
      <button onClick={() => navigate(-1)} className="btn btn-secondary mb-3">
        ← Volver
      </button>
      <h2>{product.title}</h2>
      <img src={product.thumbnail} alt={product.title} width="200" />
      <p><b>Descripción:</b> {product.description}</p>
      <p><b>Precio:</b> ${product.price}</p>
      <p><b>Rating:</b> {product.rating}</p>
      <p><b>Stock:</b> {product.stock}</p>
    </div>
  );
};

export default ProductDetail;