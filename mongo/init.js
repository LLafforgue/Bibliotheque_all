// Exécuté une seule fois, au premier démarrage, quand la base est vide.
// Crée l'utilisateur du back, limité à la base « bibliotheque ».
db = db.getSiblingDB('bibliotheque');
db.createUser({
  user: 'bibliotheque_app',
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: 'bibliotheque' }],
});
