const express = require('express');
const router = express.Router();


router.get('/', (req, res) => {
    res.sendFile("El web socket se ha iniciado correctamente");
});

module.exports = router;