const mongoose = require('mongoose');

const { MONGO_URI } = process.env;

const connectDB = async () => {
    try {
        if (!MONGO_URI) {
            throw new Error('Falta la variable de entorno MONGO_URI');
        }

        await mongoose.connect(MONGO_URI);
        console.log('Conexión a MongoDB establecida');
    } catch (err) {
        console.error('Error al conectar a MongoDB:', err);
        process.exit(1);
    }
};

module.exports = connectDB;
