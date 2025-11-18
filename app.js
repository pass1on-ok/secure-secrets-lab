const express = require('express');
const app = express();
const port = 3000;

function getDbPassword(source) {
  let password;
  if (source === 'env') {
    password = process.env.DB_PASSWORD;
  } else if (source === 'config') {
    const config = require('./config.json');
    password = config.dbPassword;
  } else if (source === 'encrypted') {
    const fs = require('fs');
    const decrypted = JSON.parse(fs.readFileSync('./secrets.decrypted.json', 'utf8'));
    password = decrypted.dbPassword;
  } else if (source === 'vault') {
    const vault = require('node-vault')({ apiVersion: 'v1', endpoint: 'http://127.0.0.1:8200' });
    vault.token = process.env.VAULT_TOKEN;
    const result = vault.read('secret/data/db').then(res => res.data.data.password);
    password = result; 
  }
  return password;
}

app.get('/test-secret', async (req, res) => {
  const source = req.query.source; 
  let password;
  if (source === 'vault') {
    const vault = require('node-vault')({ apiVersion: 'v1', endpoint: 'http://127.0.0.1:8200' });
    vault.token = process.env.VAULT_TOKEN;
    try {
      const result = await vault.read('secret/data/db');
      password = result.data.data.password;
    } catch (err) {
      return res.status(500).send('Vault error: ' + err.message);
    }
  } else {
    password = getDbPassword(source);
  }
  if (password === 'supersecretpassword') {
    res.send('Database connected successfully with secret!');
  } else {
    res.status(401).send('Invalid secret');
  }
});

app.listen(port, () => {
  console.log(`App listening at http://localhost:${port}`);
});