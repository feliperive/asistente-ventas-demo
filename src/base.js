// Datos de la tienda inventada. Es la única fuente de precios, stock, cuotas y horarios.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

export const normalizar = (texto) =>
  texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function crearBase() {
  const datos = JSON.parse(readFileSync(new URL("../datos/tienda.json", import.meta.url), "utf8"));
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE bicicletas (id TEXT PRIMARY KEY, nombre TEXT, uso TEXT, precio INTEGER CHECK (precio > 0),
      stock INTEGER CHECK (stock >= 0), autonomia_km INTEGER);
    CREATE TABLE anuncios (id TEXT PRIMARY KEY, bicicleta_id TEXT REFERENCES bicicletas(id), precio_publicado INTEGER);
    CREATE TABLE horarios (id TEXT PRIMARY KEY, texto TEXT, libre INTEGER);
    CREATE TABLE visitas (id INTEGER PRIMARY KEY, horario_id TEXT UNIQUE REFERENCES horarios(id), nombre TEXT);
  `);
  for (const tabla of ["bicicletas", "anuncios", "horarios"]) {
    for (const fila of datos[tabla]) {
      const campos = Object.keys(fila);
      db.prepare(`INSERT INTO ${tabla} (${campos.join(", ")}) VALUES (${campos.map(() => "?").join(", ")})`)
        .run(...Object.values(fila));
    }
  }
  return { db, financiamiento: datos.financiamiento, retoma: datos.retoma };
}
