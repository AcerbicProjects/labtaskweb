const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const bodyParser = require('body-parser');

dotenv.config();
connectDB();

const app = express();
const upload = require('multer')();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(upload.none()); // Parse multipart/form-data (text fields only)
app.use(express.static('public'));

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

app.use('/api', require('./src/routes/apiRoutes'));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`http://localhost:${PORT}`);
    console.log('MongoDB Connected: 127.0.0.1');
});
