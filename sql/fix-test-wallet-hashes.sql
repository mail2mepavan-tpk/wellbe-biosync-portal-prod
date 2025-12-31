-- Fix bcrypt hashes for test wallets
-- These are proper bcrypt hashes that will validate correctly

UPDATE wallet_accounts 
SET wallet_pin_hash = '$2a$10$Finnqv2WL6E5jvBFCc0w0.4OlCPb7Q/P1GYBYCt13ulT2..9CQMia'
WHERE wallet_number = '7034100000000001';
-- PIN: 1234

UPDATE wallet_accounts 
SET wallet_pin_hash = '$2a$10$ziyPKzUqcEpgraYrhF3LmO7C5BwORzX5I5MDreeSGU2VcHB9Lv7RG'
WHERE wallet_number = '7034100000000002';
-- PIN: 4321

UPDATE wallet_accounts 
SET wallet_pin_hash = '$2a$10$yUL7RRF5zBpA2UOPyiP1N.iU.bDKmgGYgzsby0VvhZk7YSTbKXKI2'
WHERE wallet_number = '7034100000000003';
-- PIN: 5555

UPDATE wallet_accounts 
SET wallet_pin_hash = '$2a$10$SEkSTBYKe9HpTzIj41o5veO7/DBlbPVIIgsSDwt1qn/wSvBSiX.yu'
WHERE wallet_number = '7034100000000004';
-- PIN: 6666

-- Also check if wallet 7034100000000006 exists
SELECT wallet_number, wallet_status, wallet_pin_hash 
FROM wallet_accounts 
WHERE wallet_number IN ('7034100000000006');