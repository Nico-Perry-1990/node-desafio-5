import express from 'express';
import cors from 'cors';
import pool from './db.js'; 
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const reportarConsulta = (req, res, next) => {
    const parametros = req.query;
    const url = req.url;
    console.log(`
    --- INFORME DE ACTIVIDAD ---
    Fecha: ${new Date().toISOString()}
    Ruta accedida: ${url}
    Query String: ${JSON.stringify(parametros)}
    ----------------------------
    `);
    next();
};

app.use(reportarConsulta);

app.get("/joyas", async (req, res) => {
    try {
        const { limits, page, order_by } = req.query;

        let consulta = "SELECT * FROM inventario";
        if (order_by) {
            const [campo, direccion] = order_by.split("_");
            const camposValidos = ['nombre', 'categoria', 'metal', 'precio', 'stock'];
            const direccionesValidas = ['ASC', 'DESC'];
            if (camposValidos.includes(campo) && direccionesValidas.includes(direccion)) {
                consulta += ` ORDER BY ${campo} ${direccion}`;
            }
        }

        if (limits) {
            consulta += ` LIMIT ${parseInt(limits)}`;
        }
        if (page && limits) {
            const offset = (parseInt(page) - 1) * parseInt(limits);
            consulta += ` OFFSET ${offset}`;
        }

        const { rows: joyas } = await pool.query(consulta);

        const totalJoyas = joyas.length;
        const stockTotal = joyas.reduce((acc, j) => acc + j.stock, 0);

        const results = joyas.map((j) => ({
            name: j.nombre,
            href: `/joyas/joya/${j.id}`,
        }));

        res.json({
            totalJoyas,
            stockTotal,
            results,
        });

    } catch (error) {
        console.error("Error en GET /joyas:", error.message);
        res.status(500).json({ error: "Error al procesar la solicitud de joyas" });
    }
});

app.get("/joyas/filtros", async (req, res) => {
    try {
        const { precio_max, precio_min, categoria, metal } = req.query;
        let filtros = [];
        const values = [];

        const agregarFiltro = (campo, comparador, valor) => {
            values.push(valor);
            const posicion = values.length;
            filtros.push(`${campo} ${comparador} $${posicion}`);
        };

        if (precio_max) agregarFiltro("precio", "<=", precio_max);
        if (precio_min) agregarFiltro("precio", ">=", precio_min);
        if (categoria) agregarFiltro("categoria", "=", categoria);
        if (metal) agregarFiltro("metal", "=", metal);

        let consulta = "SELECT * FROM inventario";
        if (filtros.length > 0) {
            consulta += ` WHERE ${filtros.join(" AND ")}`;
        }

        const { rows: joyas } = await pool.query(consulta, values);
        
        if (joyas.length === 0) {
            return res.status(404).json({ message: "No se encontraron joyas con esos filtros" });
        }

        res.json(joyas);

    } catch (error) {
        console.error("Error en GET /joyas/filtros:", error.message);
        res.status(500).json({ error: "Error al filtrar las joyas" });
    }
});

app.listen(PORT, () => console.log(`Servidor up en puerto ${PORT}`));