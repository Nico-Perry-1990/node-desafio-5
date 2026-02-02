import pool from './db.js';

const testConnection = async () => {
    try {
        const res = await pool.query('SELECT NOW()');
        console.log('conexion exitosa');
        console.log('Hora del servidor:', res.rows[0].now);
        process.exit(0);
    } catch (err) {
        console.error('sin conexion:', err.message);
        process.exit(1);
    }
};

testConnection();