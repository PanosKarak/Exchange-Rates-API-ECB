import express from "express";
import axios from "axios";
import pg from "pg";
import {parseStringPromise} from 'xml2js';
import dotenv from "dotenv";
dotenv.config();


const app = express();
const port = 3000;

const db = new pg.Client({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT,10)
});
db.connect();

app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

let ratesArray = [];

app.get("/", async (req, res) => {
  const response = await axios.get('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml');
  const data = await parseStringPromise(response.data);
  const time = data['gesmes:Envelope'].Cube[0].Cube[0].$.time;
  const rates = data['gesmes:Envelope'].Cube[0].Cube[0].Cube;

  ratesArray = rates.map(item => ({
  currency_from: 'EUR',
  currency_to: item.$.currency,
  exchange_rate: parseFloat(item.$.rate),
  timestamp: new Date(time)}));

  for (const object of ratesArray) {
    await db.query(
    "INSERT INTO rates (currency_from, currency_to, exchange_rate, timestamp) VALUES ($1,$2,$3,$4)",
    [object.currency_from, object.currency_to, object.exchange_rate, object.timestamp]
    );
  };
  res.render("index.ejs", {rates : ratesArray});
});

app.post("/currency", async (req,res) => {
  const currency = req.body.currency.toUpperCase();
  try {
    const result = await db.query(
    `SELECT exchange_rate FROM rates WHERE currency_to = $1`,
    [currency]
  );
  
  if (result.rows.length > 0){
    const rateValue = result.rows[0].exchange_rate;
    res.render("index.ejs", {  
    currency: currency,
    rate: rateValue,
    error: null,
    rates: []
  })} else {
    res.render("index.ejs", {  
    currency: currency,
    rate: null,
    error: "Currency not found, enter a valid currency",
    rates: []
  })
  }
  } catch (error) {
    console.log(error);
  };
});


app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
