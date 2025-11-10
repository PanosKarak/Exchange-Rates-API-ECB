CREATE TABLE rates 
( id SERIAL PRIMARY KEY,
 currency_from VARCHAR(3) DEFAULT 'EUR',
  currency_to VARCHAR(3),
   exchange_rate DECIMAL (15,6),
    timestamp TIMESTAMP );