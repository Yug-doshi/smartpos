(async () => {
  try {
    const res = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@smartpos.demo', password: 'password123' }),
    });

    console.log('status', res.status);
    console.log('headers', Object.fromEntries(res.headers.entries()));
    const body = await res.text();
    console.log('body', body);
  } catch (err) {
    console.error('fetch error', err);
  }
})();
