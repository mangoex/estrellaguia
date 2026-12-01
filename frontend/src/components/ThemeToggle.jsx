import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("eg_theme");
    return saved === "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      localStorage.setItem("eg_theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("eg_theme", "light");
    }
  }, [dark]);

  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={() => setDark((prev) => !prev)}
      title={dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      aria-label={dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
    >
      {dark ? <Sun size={15} /> : <Moon size={15} />}
      <span>{dark ? "Claro" : "Oscuro"}</span>
    </button>
  );
}
