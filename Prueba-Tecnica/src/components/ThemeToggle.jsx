import React, { useEffect, useState } from "react";

const ThemeToggle = () => {
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("darkMode") === "true"
  );

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add("dark-mode");
    } else {
      document.body.classList.remove("dark-mode");
    }
    localStorage.setItem("darkMode", darkMode);
  }, [darkMode]);

  return (
    <button
      className="theme-toggle shadow"
      onClick={() => setDarkMode(!darkMode)}
      title={darkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      <i className={`fa-solid ${darkMode ? "fa-sun" : "fa-moon"}`}></i>
    </button>
  );
};

export default ThemeToggle;