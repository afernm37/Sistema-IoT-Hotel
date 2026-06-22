require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User    = require('../models/user');
const Device  = require('../models/device');
const Reading = require('../models/reading');

// Usamos la URI del .env o la fija que ya te funciona
const MONGO_URI = process.env.MONGODB_URI || `mongodb://afernm37_db_user:HVBpX0tv4YSvg7Sr@ac-fxdlw4e-shard-00-00.kmmepm0.mongodb.net:27017,ac-fxdlw4e-shard-00-01.kmmepm0.mongodb.net:27017,ac-fxdlw4e-shard-00-02.kmmepm0.mongodb.net:27017/HotelIoT?ssl=true&replicaSet=atlas-deobf0-shard-0&authSource=admin&appName=Cluster0`;

async function seed() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Conectado a MongoDB (Base de datos: HotelIoT)');

        // 1. Limpieza de datos anteriores
        await User.deleteMany({ email: 'user@user.com' });
        await Device.deleteMany({ name: { $in: ['Pack Sensores Hab-101', 'Cerradura Inteligente'] } });
        await Reading.deleteMany({}); // Limpiamos lecturas para empezar de cero el TFG
        console.log('Datos anteriores eliminados');

        // 2. Crear Usuario Administrador
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('user123', salt);

        const user = await User.create({
            name: 'Alicia Admin',
            email: 'user@user.com',
            password: hashedPassword,
        });
        console.log(`Usuario creado: ${user.email}`);

        // 3. Crear Dispositivo de Habitación (Multisensor)
        const sensorDevice = await Device.create({
            name: 'Pack Sensores Hab-101',
            type: 'sensor_hub',
            location: 'Habitación 101',
            userId: user._id,
        });
        console.log(`Dispositivo registrado: ${sensorDevice.name}`);

        // 4. Generar 30 lecturas históricas (IA Training Data)
        const readings = [];
        for (let i = 0; i < 30; i++) {
            const date = new Date();
            date.setDate(date.getDate() - (29 - i));

            readings.push({
                deviceId: sensorDevice._id,
                value: Math.random() > 0.5 ? 1 : 0, // Simulamos presencia (PIR)
                temperature: parseFloat((20 + Math.random() * 10).toFixed(1)), 
                humidity: parseFloat((40 + Math.random() * 40).toFixed(1)),
                lightLevel: Math.floor(Math.random() * 1000),
                timestamp: new Date(date.setHours(9 + (i % 8), 0, 0, 0)), // Variamos las horas
            });
        }
        
        await Reading.insertMany(readings);
        console.log(`${readings.length} lecturas históricas insertadas en HotelIoT`);

        console.log('\nSEED COMPLETADO: Tu base de datos HotelIoT está lista para el TFG.');
        await mongoose.disconnect();
    } catch (err) {
        console.error('Error en el seed:', err.message);
        await mongoose.disconnect();
        process.exit(1);
    }
}

seed();