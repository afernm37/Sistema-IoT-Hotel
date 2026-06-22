const express = require('express');
const router = express.Router();

// Importamos el controlador (Asegúrate de que la ruta '../controllers/readingController' sea correcta)
const readingController = require('../controllers/readingController');

// Mapeamos las rutas con los nombres EXACTOS que me acabas de pasar
router.get('/', readingController.getHistory);
router.post('/', readingController.createReading);
router.get('/estado-puerta', readingController.estadoPuerta);
router.get('/estado-luz', readingController.estadoLuz);

module.exports = router;