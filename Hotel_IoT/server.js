require('dotenv').config(); 
const express = require('express');

// Importamos tus módulos limpios
const connectDB = require('./config/db');
const readingRoutes = require('./routes/readings.routes');
const broker = require('./services/broker'); // Tu nuevo broker MQTT a prueba de balas

const app = express();

// Middleware para que el servidor entienda JSON
app.use(express.json());

// 1. Conectar a la base de datos MongoDB Atlas
connectDB();

// 2. Definir las rutas HTTP
app.use('/api/habitacion', readingRoutes);

// 3. Arrancar el ecosistema completo
const PORT = process.env.PORT || 3000;

// Primero encendemos el Broker MQTT
broker.startBroker().then(() => {
    console.log('Broker MQTT inicializado y listo para recibir hardware.');
    
    // Luego encendemos el servidor web HTTP.
    // ¡Ojo! Le ponemos el '0.0.0.0' que usabas en clase para que Windows abra las puertas.
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Servidor HTTP Hotel_IoT corriendo en el puerto ${PORT}`);
        console.log(`Recuerda que tu API REST responde en http://Tu_IP_Local:${PORT}/api/habitacion`);
        console.log('===========================================================');
    });
}).catch(error => {
    console.error('Error crítico al arrancar el Broker MQTT:', error);
});