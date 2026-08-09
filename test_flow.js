const http = require('http');

async function run() {
  const email = 'test' + Date.now() + '@example.com';
  
  let res = await fetch('http://localhost:8082/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' })
  });
  
  res = await fetch('http://localhost:8082/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' })
  });
  const { token } = await res.json();
  
  res = await fetch('http://localhost:8082/api/scans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({ url: 'https://google.com', active: false })
  });
  const scan = await res.json();
  console.log('Scan ID:', scan.id);
  
  // wait until completed
  while (true) {
    res = await fetch('http://localhost:8082/api/scans/' + scan.id, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const s = await res.json();
    console.log('Status:', s.status);
    if (s.status === 'COMPLETED' || s.status === 'FAILED') break;
    await new Promise(r => setTimeout(r, 2000));
  }
  
  // try endpoints
  for (const ep of ['score', 'findings/grouped', 'findings/summary']) {
    res = await fetch('http://localhost:8082/api/scans/' + scan.id + '/' + ep, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log(ep, res.status);
  }
}
run();
