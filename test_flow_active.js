const http = require('http');

async function run() {
  const email = 'active' + Date.now() + '@example.com';
  
  // 1. Signup
  let res = await fetch('http://127.0.0.1:8082/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' })
  });
  
  // 2. Login
  res = await fetch('http://127.0.0.1:8082/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' })
  });
  const { token } = await res.json();
  
  // 3. Insert domain verification via db directly
  require('fs').writeFileSync('verify.sql', `DELETE FROM domain_verifications WHERE domain='example.com'; INSERT INTO domain_verifications (domain, user_id, verification_token, verified_at) SELECT 'example.com', id, 'token', NOW() FROM users WHERE email='${email}';`);
  console.log('Wrote verify.sql');
  
  const { execSync } = require('child_process');
  execSync('docker-compose exec -T postgres psql -U cyberlens_user -d cyberlens_db -f - < verify.sql');
  
  // 4. Create Active Scan
  res = await fetch('http://127.0.0.1:8082/api/scans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({ url: 'http://example.com', active: true })
  });
  const scan = await res.json();
  console.log('Active Scan ID:', scan.id);
  
  // 5. Poll
  while (true) {
    res = await fetch('http://127.0.0.1:8082/api/scans/' + scan.id, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const s = await res.json();
    console.log('Status:', s.status);
    if (s.status === 'COMPLETED' || s.status === 'FAILED') break;
    await new Promise(r => setTimeout(r, 2000));
  }
}
run();
