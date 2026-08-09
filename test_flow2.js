const http = require('http');
async function run() {
  let res = await fetch('http://localhost:8082/api/scans/3277dbea-3451-4c55-be87-acf8b8925989', {
    method: 'GET',
    headers: { 'Authorization': 'Bearer null' }
  });
  console.log('Get Scan with null token:', res.status);
}
run();
