const bcrypt = require('bcryptjs');

// Generate correct hashes for our test PINs
const pins = ['1234', '4321', '5555', '6666'];

console.log('Generating correct bcrypt hashes for test PINs:\n');

pins.forEach(pin => {
  const hash = bcrypt.hashSync(pin, 10);
  console.log(`PIN ${pin}:`);
  console.log(`Hash: ${hash}`);
  console.log(`Verified: ${bcrypt.compareSync(pin, hash)}`);
  console.log('---');
});